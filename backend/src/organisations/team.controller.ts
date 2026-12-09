import { BadRequestException, Body, Controller, Delete, HttpCode, NotFoundException, Param, Patch, Post, Req } from '@nestjs/common';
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
