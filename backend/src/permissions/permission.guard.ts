import { type CanActivate, ExecutionContext, ForbiddenException, Injectable, NotFoundException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PUBLIC, type AuthRequest } from '../auth/http-security.js';
import type { Permission, OrganisationPermission } from './catalogue.js';
import { PermissionService } from './permission.service.js';

const REQUIRED = Symbol('required-permission');
const RESTRICTED_ALLOWED = Symbol('restricted-session-allowed');
export const RestrictedAllowed = () => SetMetadata(RESTRICTED_ALLOWED, true);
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
    const session = await this.permissions.load(req.subject);
    req.permissionSession = session;
    const restricted = this.permissions.isRestricted(session);
    req.access = { restricted, assuranceLevel: restricted ? 'password' : session.assuranceLevel,
      mfaVerifiedAt: restricted ? null : session.mfaVerifiedAt, passwordOnlyAdmin: session.passwordOnlyAdmin };

    const required = this.reflector.getAllAndOverride<Requirement>(REQUIRED, targets);
    if (restricted && !this.reflector.getAllAndOverride<boolean>(RESTRICTED_ALLOWED, targets)) {
      if (required && !required.organisationParam) this.permissions.assertAllowed(session, required.permission);
      throw new ForbiddenException();
    }
    if (required?.organisationParam) {
      const id = req.params[required.organisationParam];
      // Invalid IDs have the same private-resource response as missing IDs.
      if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id ?? '')) {
        throw new NotFoundException();
      }
      await this.permissions.organisation(req.subject, id, required.permission as OrganisationPermission);
    } else if (required) this.permissions.assertAllowed(session, required.permission);
    return true;
  }
}
