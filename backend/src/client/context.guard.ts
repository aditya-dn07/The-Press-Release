import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { AuthRequest } from "../auth/http-security.js";
import type {
  Organisation,
  OrganisationMembership,
} from "../generated/prisma/client.js";
import { PermissionService } from "../permissions/permission.service.js";
import { PrismaService } from "../prisma.service.js";
export const OWNER = Symbol("client-owner"),
  OPTIONAL = Symbol("client-optional");
export const QUERY_KEYS = Symbol("client-query");
export const ClientQueries = (...keys: string[]) => SetMetadata(QUERY_KEYS, keys);
export const OwnerOnly = () => SetMetadata(OWNER, true);
export const OptionalClient = () => SetMetadata(OPTIONAL, true);
export type ClientRequest = AuthRequest & {
  client?: { organisation: Organisation; membership: OrganisationMembership };
  body: unknown;
  query: Record<string, unknown>;
};
@Injectable()
export class ClientContextGuard implements CanActivate {
  constructor(
    private readonly db: PrismaService,
    private readonly permissions: PermissionService,
    private readonly reflector: Reflector,
  ) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<ClientRequest>(),
      targets = [context.getHandler(), context.getClass()];
    await this.permissions.load(req.subject);
    if (
      Object.keys(req.query ?? {}).some(k => !(this.reflector.getAllAndOverride<string[]>(QUERY_KEYS, targets) ?? []).includes(k)) ||
      Object.keys(req.headers).some((k) =>
        /^(x-)?(organi[sz]ation-?id|org-?id|user-?id)$/i.test(k),
      ) ||
      (req.body &&
        typeof req.body === "object" &&
        Object.keys(req.body).some((k) =>
          /^(organisationId|organizationId|orgId|userId)$/i.test(k),
        ))
    )
      throw new NotFoundException();
    const memberships = await this.db.organisationMembership.findMany({
      where: { userId: req.subject.userId, revokedAt: null },
      include: { organisation: true },
    });
    if (!memberships.length) {
      if (this.reflector.getAllAndOverride<boolean>(OPTIONAL, targets))
        return true;
      throw new NotFoundException();
    }
    if (memberships.length !== 1) throw new ForbiddenException();
    const membership = memberships[0];
    req.client = { membership, organisation: membership.organisation };
    if (
      membership.organisation.verificationStatus === "suspended" &&
      !["/client/context", "/client/dashboard"].includes(req.path)
    )
      throw new ForbiddenException();
    if (
      this.reflector.getAllAndOverride<boolean>(OWNER, targets) &&
      membership.role !== "client_owner"
    )
      throw new ForbiddenException();
    return true;
  }
}
