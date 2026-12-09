import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Req } from '@nestjs/common';
import { z } from 'zod';
import type { AuthRequest } from '../auth/http-security.js';
import { RequirePermission } from '../permissions/permission.guard.js';
import { TeamService } from './team.service.js';

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException();
  return result.data;
}
function id(value: string) {
  if (!z.uuid().safeParse(value).success) throw new NotFoundException();
  return value;
}

@Controller('organisations/:id')
export class TeamController {
  constructor(private readonly team: TeamService) {}

  @Post('invitations') @HttpCode(202) @RequirePermission('org.invite', 'id')
  async issue(@Param('id') organisation: string, @Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(z.strictObject({ email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
      role: z.literal('client_contributor') }), body);
    await this.team.issue(req.subject, id(organisation), input.email);
    return { accepted: true };
  }

  @Get('invitations') @RequirePermission('org.invite', 'id')
  invitations(@Param('id') organisation: string, @Req() req: AuthRequest) {
    return this.team.invitations(req.subject, id(organisation));
  }

  @Delete('invitations/:invitationId') @HttpCode(204) @RequirePermission('org.invite', 'id')
  revokeInvitation(@Param('id') organisation: string, @Param('invitationId') invitation: string,
    @Body() body: unknown, @Req() req: AuthRequest) {
    parse(z.strictObject({}), body ?? {});
    return this.team.revokeInvitation(req.subject, id(organisation), id(invitation));
  }

  @Post('invitations/accept') @HttpCode(204)
  accept(@Param('id') organisation: string, @Body() body: unknown, @Req() req: AuthRequest) {
    const { token } = parse(z.strictObject({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/) }), body);
    // No membership required yet; the verified session email must match the invitation.
    return this.team.accept(req.subject, id(organisation), token);
  }

  @Patch('members/:userId/submit-grant') @HttpCode(204) @RequirePermission('membership.submitGrant', 'id')
  grant(@Param('id') organisation: string, @Param('userId') user: string, @Body() body: unknown, @Req() req: AuthRequest) {
    const { can_submit } = parse(z.strictObject({ can_submit: z.boolean() }), body);
    return this.team.change(req.subject, id(organisation), id(user), can_submit);
  }

  @Delete('members/:userId') @HttpCode(204) @RequirePermission('org.invite', 'id')
  revoke(@Param('id') organisation: string, @Param('userId') user: string, @Body() body: unknown, @Req() req: AuthRequest) {
    parse(z.strictObject({}), body ?? {});
    return this.team.change(req.subject, id(organisation), id(user));
  }
}
