import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth/auth.controller.js';
import { SafeErrorFilter, SessionGuard } from './auth/http-security.js';
import { IdentityService } from './auth/identity.service.js';
import { MailPort, TestMailbox } from './auth/mail.js';
import { AuthSettings } from './auth/settings.js';
import { HealthController } from './health.controller.js';
import { MembershipController } from './organisations/membership.controller.js';
import { PrismaService } from './prisma.service.js';

@Module({
  controllers: [HealthController, AuthController, MembershipController],
  providers: [PrismaService, IdentityService, AuthSettings, { provide: MailPort, useClass: TestMailbox },
    { provide: APP_GUARD, useClass: SessionGuard }, { provide: APP_FILTER, useClass: SafeErrorFilter }],
})
export class AppModule {}
