import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Extracts the authenticated user from the request object. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest<{ user: unknown }>();
  return request.user;
});
