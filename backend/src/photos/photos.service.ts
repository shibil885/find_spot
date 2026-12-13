import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { PlaceStatus } from '@prisma/client';
import sharp from 'sharp';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Injectable()
export class PhotosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly config: ConfigService,
  ) {}

  async upload(placeId: string, file: Express.Multer.File, userId: string) {
    // Verify place exists and is approved (or user is the creator)
    const place = await this.prisma.place.findUnique({ where: { id: placeId } });
    if (!place) throw new NotFoundException('Place not found');

    if (place.status !== PlaceStatus.APPROVED && place.createdById !== userId) {
      throw new ForbiddenException('You can only add photos to approved places');
    }

    // Validate file
    const maxSizeMb = this.config.get<number>('app.upload.maxFileSizeMb') ?? 10;
    this.storage.validateFile(file, {
      maxSizeMb,
      allowedMimeTypes: ALLOWED_MIME_TYPES,
    });

    // Read image dimensions using sharp
    const metadata = await sharp(file.buffer).metadata();
    const maxW = this.config.get<number>('app.upload.maxWidth') ?? 4000;
    const maxH = this.config.get<number>('app.upload.maxHeight') ?? 4000;

    if ((metadata.width ?? 0) > maxW || (metadata.height ?? 0) > maxH) {
      throw new BadRequestException(`Image dimensions exceed maximum ${maxW}×${maxH}px`);
    }

    // Generate thumbnail (800px wide, webp)
    const thumbnailBuffer = await sharp(file.buffer)
      .resize({ width: 800, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();

    const thumbnailFile: Express.Multer.File = {
      ...file,
      buffer: thumbnailBuffer,
      mimetype: 'image/webp',
      originalname: file.originalname.replace(/\.[^.]+$/, '.webp'),
    };

    const [original, thumbnail] = await Promise.all([
      this.storage.upload(file, `photos/${placeId}`),
      this.storage.upload(thumbnailFile, `thumbnails/${placeId}`),
    ]);

    const photo = await this.prisma.photo.create({
      data: {
        placeId,
        uploadedById: userId,
        imageUrl: original.url,
        thumbnailUrl: thumbnail.url,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        width: metadata.width,
        height: metadata.height,
        // Photos start as PENDING and require admin approval
        status: 'PENDING',
      },
    });

    // Update place photo count will be done on admin approval
    return photo;
  }

  async findByPlace(placeId: string, includeAll = false) {
    return this.prisma.photo.findMany({
      where: {
        placeId,
        ...(includeAll ? {} : { status: 'APPROVED' }),
      },
      include: {
        uploadedBy: { select: { id: true, username: true } },
      },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });
  }
}
