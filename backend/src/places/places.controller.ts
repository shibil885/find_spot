import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PlacesService } from './places.service';
import { CreatePlaceDto, UpdatePlaceDto, PlacesQueryDto, NearbyQueryDto } from './dto/places.dto';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthUser } from './places.service';

@ApiTags('Places')
@Controller('places')
export class PlacesController {
  constructor(private readonly placesService: PlacesService) {}

  /** GET /places/nearby — must be BEFORE /:id to avoid route conflict */
  @Get('nearby')
  @Public()
  @ApiOperation({ summary: 'Find approved places within a radius (PostGIS)' })
  async findNearby(@Query() query: NearbyQueryDto) {
    return this.placesService.findNearby(query);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'List approved places with pagination and filters' })
  async findAll(@Query() query: PlacesQueryDto) {
    return this.placesService.findAll(query);
  }

  @Get(':slug')
  @Public()
  @ApiOperation({ summary: 'Get approved place by slug (for SEO-friendly URLs)' })
  async findBySlug(@Param('slug') slug: string) {
    return this.placesService.findBySlug(slug);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a new place (starts as PENDING)' })
  async create(@Body() dto: CreatePlaceDto, @CurrentUser() user: AuthUser) {
    return this.placesService.create(dto, user);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update place details (owner or admin only)' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePlaceDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.placesService.update(id, dto, user);
  }
}
