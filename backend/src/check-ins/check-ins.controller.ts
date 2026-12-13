import { Controller, Post, Get, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CheckInsService } from './check-ins.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Check-ins')
@Controller('places/:placeId/check-in')
export class CheckInsController {
  constructor(private readonly checkInsService: CheckInsService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record a community visit ("I visited this place")' })
  async checkIn(
    @Param('placeId') placeId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.checkInsService.checkIn(placeId, user.id);
  }

  @Get('aggregate')
  @Public()
  @ApiOperation({ summary: 'Get aggregate community visit info (no individual data)' })
  async getAggregate(@Param('placeId') placeId: string) {
    return this.checkInsService.getAggregateInfo(placeId);
  }
}
