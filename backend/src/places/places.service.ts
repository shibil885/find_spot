import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePlaceDto, UpdatePlaceDto, PlacesQueryDto, NearbyQueryDto } from './dto/places.dto';
import { PlaceStatus, Role } from '@prisma/client';
import slugify from 'slugify';

export interface AuthUser {
  id: string;
  role: Role;
}

@Injectable()
export class PlacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  // Haversine distance formula (meters)
  private getDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371000; // Earth radius in meters
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────────────────────────────────

  async create(dto: CreatePlaceDto, user: AuthUser) {
    // Validate category exists
    const category = await this.prisma.category.findUnique({ where: { id: dto.categoryId } });
    if (!category) throw new BadRequestException('Invalid category');

    if (dto.subcategoryId) {
      const sub = await this.prisma.subcategory.findFirst({
        where: { id: dto.subcategoryId, categoryId: dto.categoryId },
      });
      if (!sub) throw new BadRequestException('Invalid subcategory for this category');
    }

    // Duplicate detection using Haversine
    const radius = this.config.get<number>('app.antiAbuse.duplicateDetectionRadiusMeters') ?? 100;
    const nearby = await this.findNearbyDuplicates(dto.latitude, dto.longitude, radius);

    if (nearby.length > 0) {
      throw new ConflictException({
        message: 'A place already exists nearby. Is this the same location?',
        nearbyPlaces: nearby.map((p) => ({ id: p.id, name: p.name, slug: p.slug })),
      });
    }

    const slug = await this.generateUniqueSlug(dto.name);

    // Insert using Prisma (no PostGIS)
    const created = await this.prisma.place.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description,
        status: PlaceStatus.PENDING,
        categoryId: dto.categoryId,
        subcategoryId: dto.subcategoryId ?? null,
        createdById: user.id,
        latitude: dto.latitude,
        longitude: dto.longitude,
        region: dto.region ?? 'kozhikode',
        district: dto.district ?? 'Kozhikode',
      },
    });

    return this.findById(created.id, true);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LIST (paginated, filtered)
  // ─────────────────────────────────────────────────────────────────────────

  async findAll(query: PlacesQueryDto, isAdmin = false) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const trendingVisits =
      this.config.get<number>('app.signals.trendingRecentVisits') ?? 20;
    const popularVisits =
      this.config.get<number>('app.signals.popularTotalVisits') ?? 100;

    // Build filter
    const where: Record<string, unknown> = {};

    // Only admins can see non-approved places in the general list
    if (!isAdmin) {
      where['status'] = PlaceStatus.APPROVED;
    } else if (query.status) {
      where['status'] = query.status;
    }

    if (query.region) {
      where['region'] = query.region;
    }

    if (query.category) {
      where['category'] = { slug: query.category };
    }

    if (query.subcategory) {
      where['subcategory'] = { slug: query.subcategory };
    }

    if (query.signal === 'trending') {
      where['recentVisitCount'] = { gte: trendingVisits };
    } else if (query.signal === 'popular') {
      where['visitCount'] = { gte: popularVisits };
    }

    // Full-text search using PostgreSQL ILIKE (simple for V1)
    const searchWhere = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' as const } },
            { description: { contains: query.search, mode: 'insensitive' as const } },
            { category: { name: { contains: query.search, mode: 'insensitive' as const } } },
            {
              subcategory: { name: { contains: query.search, mode: 'insensitive' as const } },
            },
          ],
        }
      : {};

    const finalWhere = { ...where, ...searchWhere };

    // Sort order
    let orderBy: Record<string, string>[];
    switch (query.sort) {
      case 'rating':
        orderBy = [{ averageRating: 'desc' }, { reviewCount: 'desc' }];
        break;
      case 'visits':
        orderBy = [{ visitCount: 'desc' }];
        break;
      default:
        orderBy = [{ createdAt: 'desc' }];
    }

    const [total, places] = await Promise.all([
      this.prisma.place.count({ where: finalWhere }),
      this.prisma.place.findMany({
        where: finalWhere,
        include: {
          category: true,
          subcategory: true,
          createdBy: { select: { id: true, username: true } },
          photos: {
            where: { status: 'APPROVED', isPrimary: true },
            take: 1,
          },
        },
        skip,
        take: limit,
        orderBy,
      }),
    ]);

    return {
      data: places.map((p) => this.formatPlace(p)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // NEARBY SEARCH (Haversine in JS — no PostGIS required)
  // ─────────────────────────────────────────────────────────────────────────

  async findNearby(query: NearbyQueryDto) {
    const { lat, lng, radius = 5000, limit = 20 } = query;

    // First, get candidates within a rough bounding box (approx: 1 deg ~= 111km)
    // This reduces the number of places we need to calculate Haversine for
    const latDelta = radius / 111000;
    const lngDelta = radius / (111000 * Math.cos((lat * Math.PI) / 180));

    const where: Record<string, unknown> = {
      status: PlaceStatus.APPROVED,
      latitude: { gte: lat - latDelta, lte: lat + latDelta },
      longitude: { gte: lng - lngDelta, lte: lng + lngDelta },
    };

    if (query.category) {
      where['category'] = { slug: query.category };
    }

    // Get all candidates in the bounding box
    const candidates = await this.prisma.place.findMany({
      where,
      include: {
        category: true,
      },
      take: 500, // Safety limit
    });

    // Calculate exact Haversine distance and filter
    const placesWithDistance = candidates
      .map((p) => {
        const distance = this.getDistanceMeters(lat, lng, p.latitude, p.longitude);
        return { ...p, distanceMeters: distance };
      })
      .filter((p) => p.distanceMeters <= radius)
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, limit);

    return placesWithDistance.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      latitude: p.latitude,
      longitude: p.longitude,
      category: {
        name: p.category.name,
        slug: p.category.slug,
        icon: p.category.icon,
        color: p.category.color,
      },
      status: p.status,
      visitCount: p.visitCount,
      recentVisitCount: p.recentVisitCount,
      reviewCount: p.reviewCount,
      averageRating: p.averageRating,
      photoCount: p.photoCount,
      distanceMeters: Math.round(p.distanceMeters),
    }));
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GET BY ID
  // ─────────────────────────────────────────────────────────────────────────

  async findById(id: string, allowPending = false) {
    const place = await this.prisma.place.findUnique({
      where: { id },
      include: {
        category: true,
        subcategory: true,
        createdBy: { select: { id: true, username: true } },
        photos: {
          where: { status: 'APPROVED' },
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!place) throw new NotFoundException('Place not found');
    if (!allowPending && place.status !== PlaceStatus.APPROVED) {
      throw new NotFoundException('Place not found');
    }

    return this.formatPlace(place);
  }

  async findBySlug(slug: string) {
    const place = await this.prisma.place.findUnique({
      where: { slug },
      include: {
        category: true,
        subcategory: true,
        createdBy: { select: { id: true, username: true } },
        photos: {
          where: { status: 'APPROVED' },
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!place || place.status !== PlaceStatus.APPROVED) {
      throw new NotFoundException('Place not found');
    }

    return this.formatPlace(place);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE (owner or admin)
  // ─────────────────────────────────────────────────────────────────────────

  async update(id: string, dto: UpdatePlaceDto, user: AuthUser) {
    const place = await this.prisma.place.findUnique({ where: { id } });
    if (!place) throw new NotFoundException('Place not found');

    // Only the creator or an admin can update
    if (user.role !== Role.ADMIN && place.createdById !== user.id) {
      throw new ForbiddenException('You do not have permission to edit this place');
    }

    const updateData: Record<string, unknown> = {};
    if (dto.name) {
      updateData['name'] = dto.name;
      updateData['slug'] = await this.generateUniqueSlug(dto.name, id);
    }
    if (dto.description) updateData['description'] = dto.description;
    if (dto.categoryId) updateData['categoryId'] = dto.categoryId;
    if (dto.subcategoryId !== undefined) updateData['subcategoryId'] = dto.subcategoryId;

    await this.prisma.place.update({ where: { id }, data: updateData });
    return this.findById(id, true);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────────────────────────────────

  private async findNearbyDuplicates(lat: number, lng: number, radiusMeters: number) {
    // Bounding box filter
    const latDelta = radiusMeters / 111000;
    const lngDelta = radiusMeters / (111000 * Math.cos((lat * Math.PI) / 180));

    const candidates = await this.prisma.place.findMany({
      where: {
        status: { in: ['PENDING', 'APPROVED'] },
        latitude: { gte: lat - latDelta, lte: lat + latDelta },
        longitude: { gte: lng - lngDelta, lte: lng + lngDelta },
      },
      select: { id: true, name: true, slug: true, latitude: true, longitude: true },
    });

    // Exact Haversine check
    return candidates
      .map((p) => ({ ...p, distance: this.getDistanceMeters(lat, lng, p.latitude, p.longitude) }))
      .filter((p) => p.distance <= radiusMeters)
      .slice(0, 5);
  }

  private async generateUniqueSlug(name: string, excludeId?: string): Promise<string> {
    const base = slugify(name, { lower: true, strict: true, locale: 'en' });
    let slug = base;
    let counter = 1;

    while (true) {
      const existing = await this.prisma.place.findFirst({
        where: {
          slug,
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
      });
      if (!existing) break;
      slug = `${base}-${counter++}`;
    }

    return slug;
  }

  /** Formats a place for API response — computes community signal badge */
  private formatPlace(place: Record<string, unknown> & {
    visitCount: number;
    recentVisitCount: number;
    category: { name: string; slug: string; icon: string | null; color: string | null };
  }) {
    const verifiedMin = this.config.get<number>('app.signals.communityVerifiedMinVisits') ?? 5;
    const trendingMin = this.config.get<number>('app.signals.trendingRecentVisits') ?? 20;
    const popularMin = this.config.get<number>('app.signals.popularTotalVisits') ?? 100;

    let communitySignal: string | null = null;
    const visitCount = place['visitCount'] as number;
    const recentVisitCount = place['recentVisitCount'] as number;

    if (visitCount >= popularMin) {
      communitySignal = 'Popular';
    } else if (recentVisitCount >= trendingMin) {
      communitySignal = 'Trending';
    } else if (visitCount >= verifiedMin) {
      communitySignal = 'Community Verified';
    } else if (visitCount > 0) {
      communitySignal = 'New';
    }

    return { ...place, communitySignal };
  }
}