import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { PlacesModule } from './places/places.module';
import { PhotosModule } from './photos/photos.module';
import { ReviewsModule } from './reviews/reviews.module';
import { CheckInsModule } from './check-ins/check-ins.module';
import { StorageModule } from './storage/storage.module';
import appConfig from './config/app.config';

@Module({
  imports: [
    // Config — loads .env, validates required vars
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
      envFilePath: ['.env'],
    }),

    // Rate limiting — protects all routes by default
    ThrottlerModule.forRoot([
      {
        name: 'global',
        ttl: 60_000, // 1 minute window
        limit: 120,  // 120 requests per window per IP
      },
    ]),

    // Core infrastructure
    PrismaModule,
    StorageModule,

    // Domain modules (only implemented ones)
    AuthModule,
    PlacesModule,
    PhotosModule,
    ReviewsModule,
    CheckInsModule,
    // UsersModule,       // TODO: create src/users/
    // CategoriesModule,  // TODO: create src/categories/
    // ReportsModule,     // TODO: create src/reports/ (controller + module)
    // AdminModule,       // TODO: create src/admin/
  ],
})
export class AppModule {}
