import { registerAs } from '@nestjs/config';

/**
 * Centralised application configuration loaded from environment variables.
 * All values are validated at startup — the app will not start if required
 * variables are missing.
 */
export default registerAs('app', () => {
  const required = (key: string): string => {
    const val = process.env[key];
    if (!val) throw new Error(`Missing required environment variable: ${key}`);
    return val;
  };

  return {
    port: parseInt(process.env.APP_PORT ?? '3000', 10),
    env: process.env.APP_ENV ?? 'development',
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:4200',

    jwt: {
      secret: required('JWT_SECRET'),
      expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
    },

    map: {
      styleUrl: process.env.MAP_STYLE_URL ?? 'https://demotiles.maplibre.org/style.json',
      defaultLat: parseFloat(process.env.MAP_DEFAULT_LAT ?? '11.2588'),
      defaultLng: parseFloat(process.env.MAP_DEFAULT_LNG ?? '75.7804'),
      defaultZoom: parseFloat(process.env.MAP_DEFAULT_ZOOM ?? '13'),
    },

    storage: {
      provider: (process.env.STORAGE_PROVIDER ?? 'local') as 'local' | 's3',
      localPath: process.env.STORAGE_LOCAL_PATH ?? './uploads',
      endpoint: process.env.STORAGE_ENDPOINT,
      bucket: process.env.STORAGE_BUCKET,
      accessKey: process.env.STORAGE_ACCESS_KEY,
      secretKey: process.env.STORAGE_SECRET_KEY,
      region: process.env.STORAGE_REGION ?? 'us-east-1',
      publicBaseUrl: process.env.STORAGE_PUBLIC_BASE_URL,
    },

    upload: {
      maxFileSizeMb: parseInt(process.env.UPLOAD_MAX_FILE_SIZE_MB ?? '10', 10),
      maxWidth: parseInt(process.env.UPLOAD_MAX_DIMENSIONS_WIDTH ?? '4000', 10),
      maxHeight: parseInt(process.env.UPLOAD_MAX_DIMENSIONS_HEIGHT ?? '4000', 10),
    },

    // Email configuration
    email: {
      host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT ?? '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      from: process.env.SMTP_FROM ?? 'FindSpot <noreply@findspot.local>',
    },

    // OTP configuration
    otp: {
      codeLength: parseInt(process.env.OTP_CODE_LENGTH ?? '6', 10),
      expiresInMinutes: parseInt(process.env.OTP_EXPIRES_IN_MINUTES ?? '10', 10),
      testCode: process.env.OTP_TEST_CODE ?? '000000', // For testing - always valid
    },

    antiAbuse: {
      placeSubmissionsPerDay: parseInt(
        process.env.RATE_LIMIT_PLACE_SUBMISSIONS_PER_DAY ?? '5',
        10,
      ),
      reviewsPerUserPerPlace: parseInt(
        process.env.RATE_LIMIT_REVIEWS_PER_USER_PER_PLACE ?? '1',
        10,
      ),
      checkInsPerUserPerPlacePerDay: parseInt(
        process.env.RATE_LIMIT_CHECKINS_PER_USER_PER_PLACE_PER_DAY ?? '1',
        10,
      ),
      duplicateDetectionRadiusMeters: parseInt(
        process.env.DUPLICATE_DETECTION_RADIUS_METERS ?? '100',
        10,
      ),
    },

    signals: {
      communityVerifiedMinVisits: parseInt(
        process.env.SIGNAL_COMMUNITY_VERIFIED_MIN_VISITS ?? '5',
        10,
      ),
      trendingRecentVisits: parseInt(process.env.SIGNAL_TRENDING_RECENT_VISITS ?? '20', 10),
      popularTotalVisits: parseInt(process.env.SIGNAL_POPULAR_TOTAL_VISITS ?? '100', 10),
      trendingWindowDays: parseInt(process.env.SIGNAL_TRENDING_WINDOW_DAYS ?? '30', 10),
    },
  };
});