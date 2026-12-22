import { ForbiddenException, Injectable, UseGuards, applyDecorators } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../constants/role.type.js';
import type { SessionUser } from '../repositories/session.repository.js';

const AllowedRoles = Reflector.createDecorator<Role[]>();

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride(AllowedRoles, [
      context.getHandler(), context.getClass(),
    ]);
    const { user } = context.switchToHttp().getRequest<{ user?: SessionUser }>();
    if (!roles?.some((role) => role === user?.role)) throw new ForbiddenException('Rol no autorizado');
    return true;
  }
}

export const RequireRoles = (...roles: Role[]) => applyDecorators(AllowedRoles(roles), UseGuards(RolesGuard));
