import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole as PrismaUserRole } from '@multigame/database';
import { AuthService } from './auth.service';
import { ROLES_KEY, type AuthenticatedUserContext } from './auth.decorators';

export function extractBearerToken(headerValue?: string): string | null {
  if (!headerValue || !headerValue.startsWith('Bearer ')) return null;
  const token = headerValue.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      authUser?: AuthenticatedUserContext;
    }>();

    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedException('Authentication required. Please sign in.');
    }

    request.authUser = await this.authService.verifySessionToken(token);
    return true;
  }
}

@Injectable()
export class OptionalSessionAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      authUser?: AuthenticatedUserContext;
    }>();

    const token = extractBearerToken(request.headers.authorization);
    if (!token) return true;

    try {
      request.authUser = await this.authService.verifySessionToken(token);
    } catch {
      // Optional guard allows guest fallback if token is absent or expired
    }
    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<PrismaUserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest<{
      authUser?: AuthenticatedUserContext;
    }>();
    const role = request.authUser?.role;
    if (!role || !requiredRoles.includes(role)) {
      throw new ForbiddenException('Administrator permission required.');
    }
    return true;
  }
}
