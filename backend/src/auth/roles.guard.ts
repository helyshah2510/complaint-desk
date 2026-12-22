import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator.js'; // Adjust path to your decorator
import { UserRole } from '../entities/user.entity.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // 1. No sticker on the route? Let everyone (who passed JwtAuthGuard) in
    if (!allowed || allowed.length === 0) {
      return true;
    }

    // 2. Get the user from the request (attached earlier by JwtAuthGuard)
    const { user } = context.switchToHttp().getRequest();

    // 3. If the user's role isn't in the allowed list, throw ForbiddenException
    if (!user || !allowed.includes(user.role)) {
      throw new ForbiddenException('You do not have permission to access this resource');
    }

    return true;
  }
}
