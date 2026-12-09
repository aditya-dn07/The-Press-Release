import { Controller, Get, Req } from '@nestjs/common';
import type { AuthRequest } from '../auth/http-security.js';
import { PrismaService } from '../prisma.service.js';
import { RequirePermission } from '../permissions/permission.guard.js';

@Controller('me/organisations')
export class MembershipController {
  constructor(private readonly db: PrismaService) {}

  @Get() @RequirePermission('reader.profile')
  listOwn(@Req() request: AuthRequest) {
    return this.db.organisationMembership.findMany({
      where: { userId: request.subject.userId, revokedAt: null },
      select: {
        role: true,
        organisation: { select: { id: true, name: true, verificationStatus: true } },
      },
      orderBy: { organisationId: 'asc' },
    });
  }
}
