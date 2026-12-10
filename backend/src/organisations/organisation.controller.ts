import { BadRequestException, Body, Controller, Get, Headers, NotFoundException, Param, Patch, Post, Req } from '@nestjs/common';
import { z } from 'zod';
import type { AuthRequest } from '../auth/http-security.js';
import { RequirePermission } from '../permissions/permission.guard.js';
import { OrganisationService } from './organisation.service.js';

import {publisherInput} from '../client/contracts.js';
const creation = publisherInput;
const note = z.string().trim().min(1).max(4000);
const verification = z.strictObject({ note });
const rejection = z.strictObject({ note, reason: z.string().trim().min(1).max(4000) });
const statusValues = { Unverified: 'unverified', Pending: 'pending_verification', Verified: 'verified',
  Rejected: 'denied', Suspended: 'suspended' } as const;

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
    const input=parse(creation,body);
    return this.organisations.create(req.subject,input.name,parse(z.uuid(),key),input);
  }

  @Get('organisations/:id') @RequirePermission('org.profile', 'id')
  get(@Param('id') id: string, @Req() req: AuthRequest) {
    return this.organisations.get(req.subject, privateId(id));
  }

  @Post('admin/organisations/:id/verify') @RequirePermission('org.verify')
  verify(@Param('id') id: string, @Body() body: unknown, @Req() req: AuthRequest) {
    return this.organisations.verify(req.subject, privateId(id), 'verified', parse(verification, body).note);
  }

  @Post('admin/organisations/:id/reject-verification') @RequirePermission('org.verify')
  reject(@Param('id') id: string, @Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(rejection, body);
    return this.organisations.verify(req.subject, privateId(id), 'denied', input.note, input.reason);
  }

  @Patch('admin/organisations/:id/verification') @RequirePermission('org.verify')
  decide(@Param('id') id: string, @Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(z.strictObject({ status: z.enum(['Unverified','Pending','Verified','Rejected','Suspended']), note, reason: note.optional() }), body);
    if (input.status === 'Rejected' && !input.reason) throw new BadRequestException();
    return this.organisations.verify(req.subject, privateId(id), statusValues[input.status], input.note, input.reason);
  }
}
