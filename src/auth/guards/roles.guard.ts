import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../enums/user-role.enum';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: { role?: UserRole } }>();
    const role = request.user?.role;

    if (!role) {
      throw new UnauthorizedException({
        message: 'Authenticated user role is missing in token payload',
        code: 'ROLE_MISSING',
      });
    }

    if (!requiredRoles.includes(role)) {
      throw new ForbiddenException({
        message: 'Insufficient role for this endpoint',
        code: 'INSUFFICIENT_ROLE',
        requiredRoles,
        currentRole: role,
      });
    }

    return true;
  }
}
