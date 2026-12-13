import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { PlaceStatus } from '@prisma/client';

@Injectable()
export class CheckInsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async checkIn(placeId: string, userId: string) {
    const place = await this.prisma.place.findUnique({ where: { id: placeId } });
    if (!place || place.status !== PlaceStatus.APPROVED) {
      throw new NotFoundException('Place not found');
    }

    // Rate limiting: one check-in per user per place per day
    const windowDays = 1;
    const since = new Date();
    since.setDate(since.getDate() - windowDays);

    const recentCheckIn = await this.prisma.checkIn.findFirst({
      where: {
        placeId,
        userId,
        createdAt: { gte: since },
      },
    });

    if (recentCheckIn) {
      throw new ConflictException('You have already checked in to this place today');
    }

    const checkIn = await this.prisma.checkIn.create({
      data: { placeId, userId },
    });

    // Update visit counts synchronously for V1 simplicity
    await this.updateVisitCounts(placeId);

    return {
      message: 'Check-in recorded successfully',
      checkInId: checkIn.id,
      // Return aggregate only — never individual user location
      aggregateInfo: await this.getAggregateInfo(placeId),
    };
  }

  async getAggregateInfo(placeId: string) {
    const place = await this.prisma.place.findUnique({
      where: { id: placeId },
      select: { visitCount: true, recentVisitCount: true },
    });

    if (!place) return null;

    const trendingDays = this.config.get<number>('app.signals.trendingWindowDays') ?? 30;
    const verifiedMin = this.config.get<number>('app.signals.communityVerifiedMinVisits') ?? 5;
    const trendingMin = this.config.get<number>('app.signals.trendingRecentVisits') ?? 20;
    const popularMin = this.config.get<number>('app.signals.popularTotalVisits') ?? 100;

    let signal: string | null = null;
    if (place.visitCount >= popularMin) signal = 'Popular';
    else if (place.recentVisitCount >= trendingMin) signal = 'Trending';
    else if (place.visitCount >= verifiedMin) signal = 'Community Verified';

    return {
      // Aggregate counts only — no individual user data exposed
      totalVisits: place.visitCount,
      recentVisits: place.recentVisitCount,
      signal,
      windowDays: trendingDays,
    };
  }

  private async updateVisitCounts(placeId: string) {
    const trendingDays = this.config.get<number>('app.signals.trendingWindowDays') ?? 30;
    const since = new Date();
    since.setDate(since.getDate() - trendingDays);

    const [total, recent] = await Promise.all([
      this.prisma.checkIn.count({ where: { placeId } }),
      this.prisma.checkIn.count({ where: { placeId, createdAt: { gte: since } } }),
    ]);

    await this.prisma.place.update({
      where: { id: placeId },
      data: { visitCount: total, recentVisitCount: recent },
    });
  }
}
