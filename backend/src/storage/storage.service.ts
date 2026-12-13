import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import * as fs from 'fs/promises';
import * as crypto from 'crypto';

export interface StorageUploadResult {
  url: string;
  key: string;
}

export interface FileValidationOptions {
  maxSizeMb: number;
  allowedMimeTypes: string[];
}

/**
 * StorageService abstracts file storage operations.
 * In V1 we use local disk storage.
 * The interface is designed so an S3 adapter can replace it without
 * changing any other code.
 */
@Injectable()
export class StorageService {
  private readonly provider: 'local' | 's3';
  private readonly localPath: string;
  private readonly publicBaseUrl: string;

  constructor(private readonly config: ConfigService) {
    this.provider = config.get<'local' | 's3'>('app.storage.provider') ?? 'local';
    this.localPath = config.get<string>('app.storage.localPath') ?? './uploads';
    this.publicBaseUrl =
      config.get<string>('app.storage.publicBaseUrl') ??
      `http://localhost:${config.get('app.port') ?? 3000}/uploads`;
  }

  async upload(
    file: Express.Multer.File,
    prefix = 'photos',
  ): Promise<StorageUploadResult> {
    const ext = path.extname(file.originalname).toLowerCase();
    const key = `${prefix}/${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;

    if (this.provider === 'local') {
      return this.uploadLocal(file, key);
    }

    // S3 placeholder — swap in the real SDK call here
    throw new Error('S3 storage not yet configured. Set STORAGE_PROVIDER=local for development.');
  }

  private async uploadLocal(
    file: Express.Multer.File,
    key: string,
  ): Promise<StorageUploadResult> {
    const fullPath = path.join(this.localPath, key);
    const dir = path.dirname(fullPath);

    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(fullPath, file.buffer);

    return {
      url: `${this.publicBaseUrl}/${key}`,
      key,
    };
  }

  async delete(key: string): Promise<void> {
    if (this.provider === 'local') {
      const fullPath = path.join(this.localPath, key);
      try {
        await fs.unlink(fullPath);
      } catch {
        // File may already be gone — not fatal
      }
    }
  }

  validateFile(file: Express.Multer.File, options: FileValidationOptions): void {
    const maxBytes = options.maxSizeMb * 1024 * 1024;

    if (file.size > maxBytes) {
      throw new BadRequestException(`File size exceeds maximum of ${options.maxSizeMb}MB`);
    }

    if (!options.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Invalid file type. Allowed: ${options.allowedMimeTypes.join(', ')}`,
      );
    }
  }
}
