import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
/**
 * @Public() marks a route as publicly accessible (no JWT required).
 * Apply to auth routes, public GET endpoints, etc.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
