import { BadRequestException, Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { z } from 'zod';
import { RestrictedAllowed } from '../permissions/permission.guard.js';
import { csrf, type AuthRequest } from './http-security.js';
import { MfaService } from './mfa.service.js';
import { AuthSettings } from './settings.js';
import { trustedClientAddress } from '../gateway.js';

const totp = z.strictObject({ code: z.string().regex(/^\d{6}$/) });
function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new BadRequestException();
  return result.data;
}

@Controller('auth/mfa') @RestrictedAllowed()
export class MfaController {
  constructor(private readonly mfa: MfaService, private readonly settings: AuthSettings) {}

  @Post('enrol/begin') @HttpCode(200)
  begin(@Body() body: unknown, @Req() req: AuthRequest) {
    parse(z.strictObject({}), body ?? {});
    return this.mfa.begin(req.subject);
  }

  @Post('enrol/confirm') @HttpCode(200)
  confirm(@Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(totp, body);
    return this.mfa.confirm(req.subject, trustedClientAddress(req), input.code);
  }

  @Post('verify') @HttpCode(200)
  async verify(@Body() body: unknown, @Req() req: AuthRequest, @Res({ passthrough: true }) res: ServerResponse) {
    const input = parse(z.union([totp, z.strictObject({ backupCode: z.string().regex(/^[A-Za-z0-9_-]{22}$/) })]), body);
    const raw = await this.mfa.verify(req.subject, trustedClientAddress(req), input);
    res.setHeader('Set-Cookie', this.settings.cookie(raw));
    return { csrfToken: csrf(this.settings.values.AUTH_SECRET, raw) };
  }

  @Post('backup-codes/regenerate') @HttpCode(200)
  regenerate(@Body() body: unknown, @Req() req: AuthRequest) {
    const input = parse(totp, body);
    return this.mfa.regenerate(req.subject, trustedClientAddress(req), input.code);
  }
}
