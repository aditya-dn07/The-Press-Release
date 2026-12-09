import { type CanActivate, ExecutionContext, Injectable, NotFoundException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PUBLIC, type AuthRequest } from '../auth/http-security.js';
import type { Permission, OrganisationPermission } from './catalogue.js';
import { PermissionService } from './permission.service.js';

const REQUIRED = Symbol('required-permission');
type Requirement = { permission: Permission; organisationParam?: string };
export const RequirePermission = (permission: Permission, organisationParam?: string) =>
  SetMetadata(REQUIRED, { permission, organisationParam } satisfies Requirement);

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly permissions: PermissionService) {}

  async canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, targets)) return true;
    const req = context.switchToHttp().getRequest<AuthRequest & { params: Record<string, string> }>();
    // Reload even for authenticated routes without an action annotation.
    await this.permissions.load(req.subject);
    const required = this.reflector.getAllAndOverride<Requirement>(REQUIRED, targets);
    if (required?.organisationParam) {
      const id = req.params[required.organisationParam];
      // Invalid IDs have the same private-resource response as missing IDs.
      if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id ?? '')) {
        throw new NotFoundException();
      }
      await this.permissions.organisation(req.subject, id, required.permission as OrganisationPermission);
    } else if (required) await this.permissions.require(req.subject, required.permission);
    return true;
  }
}
