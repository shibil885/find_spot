import {
  Controller,
  Post,
  Get,
  Param,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  FileTypeValidator,
  MaxFileSizeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { PhotosService } from './photos.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { memoryStorage } from 'multer';

@ApiTags('Photos')
@Controller('places/:placeId/photos')
export class PhotosController {
  constructor(private readonly photosService: PhotosService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a photo for a place (starts as PENDING)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('photo', { storage: memoryStorage() }))
  async upload(
    @Param('placeId') placeId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB client-side check
          new FileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
    @CurrentUser() user: { id: string },
  ) {
    return this.photosService.upload(placeId, file, user.id);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get approved photos for a place' })
  async findByPlace(@Param('placeId') placeId: string) {
    return this.photosService.findByPlace(placeId);
  }
}
