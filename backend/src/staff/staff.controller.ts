import { BadRequestException, Body, Controller, HttpCode, Param, Patch, Post, Req } from '@nestjs/common';
import { z } from 'zod';
import type { AuthRequest } from '../auth/http-security.js';
import { RequirePermission } from '../permissions/permission.guard.js';
import { StaffService } from './staff.service.js';

const role = z.enum(['administrator', 'editor', 'finance', 'support']);
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException();
  return result.data;
}

@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Post('invitations') @HttpCode(202) @RequirePermission('staff.invite')
  invite(@Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(z.strictObject({ email: z.string().trim().toLowerCase().max(254).pipe(z.email()), role }), body);
    return this.staff.invite(req.subject, input.email, input.role);
  }

  @Post('invitations/accept') @HttpCode(204)
  accept(@Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(z.strictObject({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/) }), body);
    return this.staff.accept(req.subject, input.token);
  }

  @Patch(':id/role') @HttpCode(204) @RequirePermission('staff.changeRole')
  role(@Param('id') id: string, @Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(z.strictObject({ role: role.nullable() }), body);
    return this.staff.changeRole(req.subject, parse(z.uuid(), id), input.role);
  }

  @Patch(':id/status') @HttpCode(204) @RequirePermission('staff.status')
  status(@Param('id') id: string, @Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(z.strictObject({ status: z.enum(['active', 'suspended']) }), body);
    return this.staff.setStatus(req.subject, parse(z.uuid(), id), input.status);
  }

  @Post(':id/recovery') @HttpCode(204) @RequirePermission('staff.recovery')
  recover(@Param('id') id: string, @Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(z.strictObject({ action: z.enum(['password', 'reset_mfa']) }), body);
    return this.staff.recover(req.subject, parse(z.uuid(), id), input.action === 'reset_mfa');
  }
}
