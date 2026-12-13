import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  Min,
  Max,
  MinLength,
  MaxLength,
  IsInt,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PlaceStatus } from '@prisma/client';

export class CreatePlaceDto {
  @ApiProperty({ example: 'Hidden Riverside Spot' })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'A peaceful spot by the river, popular with locals...' })
  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  @MaxLength(2000)
  description!: string;

  @ApiProperty({ example: 11.2588 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @ApiProperty({ example: 75.7804 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  @ApiProperty({ example: 'cuid_of_category' })
  @IsString()
  @IsNotEmpty()
  categoryId!: string;

  @ApiPropertyOptional({ example: 'cuid_of_subcategory' })
  @IsOptional()
  @IsString()
  subcategoryId?: string;

  @ApiPropertyOptional({ example: 'kozhikode', default: 'kozhikode' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  region?: string;

  @ApiPropertyOptional({ example: 'Kozhikode' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;
}

export class UpdatePlaceDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(20)
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subcategoryId?: string;
}

export class PlacesQueryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ example: 'waterfall' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 'nature' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'waterfall' })
  @IsOptional()
  @IsString()
  subcategory?: string;

  @ApiPropertyOptional({ enum: PlaceStatus })
  @IsOptional()
  @IsEnum(PlaceStatus)
  status?: PlaceStatus;

  @ApiPropertyOptional({ example: 'kozhikode' })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({ description: 'Sort by: recent | rating | visits' })
  @IsOptional()
  @IsString()
  sort?: 'recent' | 'rating' | 'visits';

  @ApiPropertyOptional({ description: 'Filter: trending | popular' })
  @IsOptional()
  @IsString()
  signal?: 'trending' | 'popular';
}

export class NearbyQueryDto {
  @ApiProperty({ example: 11.2588 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  @Type(() => Number)
  lat!: number;

  @ApiProperty({ example: 75.7804 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  @Type(() => Number)
  lng!: number;

  @ApiPropertyOptional({ example: 5000, description: 'Radius in meters (max 50000)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(50000)
  radius?: number = 5000;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 20;
}