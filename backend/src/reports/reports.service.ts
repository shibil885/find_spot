import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/report.dto';
import { ReportTargetType } from '@prisma/client';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateReportDto, userId: string) {
    // Validate target matches targetType and exactly one ID provided
    this.validateTarget(dto);

    // Prevent duplicate reports from the same user for the same target
    const existingReport = await this.findExistingReport(dto, userId);
    if (existingReport) {
      throw new ConflictException('You have already reported this content');
    }

    return this.prisma.report.create({
      data: {
        reportedById: userId,
        targetType: dto.targetType,
        reason: dto.reason,
        description: dto.description,
        placeId: dto.placeId,
        photoId: dto.photoId,
        reviewId: dto.reviewId,
      },
    });
  }

  private validateTarget(dto: CreateReportDto) {
    const { targetType, placeId, photoId, reviewId } = dto;
    const ids = [placeId, photoId, reviewId].filter(Boolean);

    if (ids.length !== 1) {
      throw new BadRequestException('Exactly one target ID (placeId, photoId, or reviewId) must be provided');
    }

    if (targetType === ReportTargetType.PLACE && !placeId) {
      throw new BadRequestException('placeId required for PLACE reports');
    }
    if (targetType === ReportTargetType.PHOTO && !photoId) {
      throw new BadRequestException('photoId required for PHOTO reports');
    }
    if (targetType === ReportTargetType.REVIEW && !reviewId) {
      throw new BadRequestException('reviewId required for REVIEW reports');
    }
  }

  private async findExistingReport(dto: CreateReportDto, userId: string) {
    return this.prisma.report.findFirst({
      where: {
        reportedById: userId,
        targetType: dto.targetType,
        placeId: dto.placeId ?? undefined,
        photoId: dto.photoId ?? undefined,
        reviewId: dto.reviewId ?? undefined,
      },
    });
  }
}
