import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/review.dto';
import { PlaceStatus } from '@prisma/client';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(placeId: string, dto: CreateReviewDto, userId: string) {
    const place = await this.prisma.place.findUnique({ where: { id: placeId } });
    if (!place || place.status !== PlaceStatus.APPROVED) {
      throw new NotFoundException('Place not found');
    }

    // Enforce one review per user per place (also enforced by DB unique constraint)
    const existing = await this.prisma.review.findUnique({
      where: { placeId_userId: { placeId, userId } },
    });
    if (existing) {
      throw new ConflictException('You have already reviewed this place');
    }

    const review = await this.prisma.review.create({
      data: {
        placeId,
        userId,
        rating: dto.rating,
        comment: dto.comment,
      },
    });

    // Recalculate aggregate rating — NEVER trust client values
    await this.recalculateRating(placeId);

    return review;
  }

  async findByPlace(placeId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [total, reviews] = await Promise.all([
      this.prisma.review.count({ where: { placeId } }),
      this.prisma.review.findMany({
        where: { placeId },
        include: {
          user: { select: { id: true, username: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      data: reviews,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Recalculates and updates the aggregate rating for a place.
   * This is always computed server-side — the client cannot influence it.
   */
  private async recalculateRating(placeId: string) {
    const result = await this.prisma.review.aggregate({
      where: { placeId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await this.prisma.place.update({
      where: { id: placeId },
      data: {
        averageRating: result._avg.rating,
        reviewCount: result._count.rating,
      },
    });
  }
}
