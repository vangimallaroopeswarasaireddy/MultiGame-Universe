import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UserRole as PrismaUserRole } from '@multigame/database';

export const ROLES_KEY = 'mg_required_roles';
export const Roles = (...roles: PrismaUserRole[]) => SetMetadata(ROLES_KEY, roles);

export interface AuthenticatedUserContext {
  userId: string;
  sessionId: string;
  email: string;
  role: PrismaUserRole;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUserContext | undefined => {
    const req = ctx.switchToHttp().getRequest<{ authUser?: AuthenticatedUserContext }>();
    return req.authUser;
  },
);
