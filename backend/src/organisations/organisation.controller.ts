import { BadRequestException, Body, Controller, Get, Headers, NotFoundException, Param, Post, Req } from '@nestjs/common';
import { z } from 'zod';
import type { AuthRequest } from '../auth/http-security.js';
import { RequirePermission } from '../permissions/permission.guard.js';
import { OrganisationService } from './organisation.service.js';

const creation = z.strictObject({ name: z.string().trim().min(1).max(200) });
const verification = z.strictObject({ note: z.string().max(4000) });

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException();
  return result.data;
}
function privateId(value: string) {
  if (!z.uuid().safeParse(value).success) throw new NotFoundException();
  return value;
}

@Controller()
export class OrganisationController {
  constructor(private readonly organisations: OrganisationService) {}

  @Post('organisations') @RequirePermission('publisher.activate')
  create(@Body() body: unknown, @Headers('idempotency-key') key: unknown, @Req() req: AuthRequest) {
    return this.organisations.create(req.subject, parse(creation, body).name, parse(z.uuid(), key));
  }

  @Get('organisations/:id') @RequirePermission('org.profile', 'id')
  get(@Param('id') id: string, @Req() req: AuthRequest) {
    return this.organisations.get(req.subject, privateId(id));
  }

  @Post('admin/organisations/:id/verify') @RequirePermission('org.verify')
  verify(@Param('id') id: string, @Body() body: unknown, @Req() req: AuthRequest) {
    return this.organisations.verify(req.subject, privateId(id), true, parse(verification, body).note);
  }

  @Post('admin/organisations/:id/reject-verification') @RequirePermission('org.verify')
  reject(@Param('id') id: string, @Body() body: unknown, @Req() req: AuthRequest) {
    return this.organisations.verify(req.subject, privateId(id), false, parse(verification, body).note);
  }
}
