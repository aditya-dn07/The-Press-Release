import { CmsMediaController } from "./editorial/cms-media.controller.js";
import { ShareController, PreviewController } from './shares/share.controller.js';
import { PreviewTickets } from './shares/preview-tickets.js';
import { PreviewTicketController } from './shares/preview-ticket.controller.js';
import { EditorialController } from './editorial/editorial.controller.js';
import { EditorialService } from './editorial/editorial.service.js';
import { AdminService } from './editorial/admin.service.js';
import { PublicationService } from './publishing/publication.service.js';
import { ReportController } from './publishing/report.controller.js';
import { ShareService } from './shares/share.service.js';
import { LogoController } from "./media/logo.controller.js";
import { LogoService } from "./media/logo.service.js";
import { PublicMediaService } from "./public/media.service.js";
import { PublicMediaController } from "./public/media.controller.js";
import { uploadLimit } from "./media/policy.js";
import { MediaController } from "./media/media.controller.js";
import { MediaService } from "./media/media.service.js";
import { Module } from "@nestjs/common";
import { ReleaseController } from "./releases/release.controller.js";
import { ReleaseService } from "./releases/release.service.js";
import { ClientController } from "./client/client.controller.js";
import { ClientService } from "./client/client.service.js";
import { ClientContextGuard } from "./client/context.guard.js";
import { ClientNotifications } from "./client/notifications.service.js";
import { ReaderController } from "./reader/reader.controller.js";
import { ReaderService } from "./reader/reader.service.js";
import { DiscoveryController } from "./public/discovery.controller.js";
import { ContactController } from "./public/contact.controller.js";
import { DiscoveryService } from "./public/discovery.service.js";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { AuthController } from "./auth/auth.controller.js";
import { SafeErrorFilter, SessionGuard } from "./auth/http-security.js";
import { IdentityService } from "./auth/identity.service.js";
import { LocalStorage, StoragePort } from "./media/storage.js";
import { LocalOutbox } from "./auth/local-outbox.js";
import { ResendMail } from "./auth/resend-mail.js";
import { BrevoMail } from "./auth/brevo-mail.js";
import { EnvironmentAdministrator } from "./staff/environment-admin.js";
import { MailPort, TestMailbox, DisabledMail } from "./auth/mail.js";
import { AuthSettings } from "./auth/settings.js";
import { StaffController } from "./staff/staff.controller.js";
import { StaffService } from "./staff/staff.service.js";
import { HealthController } from "./health.controller.js";
import { MembershipController } from "./organisations/membership.controller.js";
import { PrismaService } from "./prisma.service.js";
import { PermissionGuard } from "./permissions/permission.guard.js";
import { PermissionService } from "./permissions/permission.service.js";
import { OrganisationController } from "./organisations/organisation.controller.js";
import { OrganisationService } from "./organisations/organisation.service.js";
import { TeamController } from "./organisations/team.controller.js";
import { TeamService } from "./organisations/team.service.js";
import { MfaController } from "./auth/mfa.controller.js";
import { MfaService } from "./auth/mfa.service.js";

import { PublisherAdminService } from "./editorial/publisher-admin.service.js";
import { PublisherAdminController } from "./editorial/publisher-admin.controller.js";

@Module({
  controllers: [
    EditorialController, CmsMediaController, PublisherAdminController, ReportController,
    ShareController, PreviewController, PreviewTicketController,
    LogoController,
    PublicMediaController,
    MediaController,
    ReleaseController,
    ClientController,
    ReaderController,
    DiscoveryController,
    ContactController,
    StaffController,
    HealthController,
    AuthController,
    MembershipController,
    OrganisationController,
    TeamController,
    MfaController,
  ],
  providers: [
    EditorialService, AdminService, PublisherAdminService, PublicationService,
    ShareService, PreviewTickets,
    LogoService,
    PublicMediaService,
    MediaService,
    ReleaseService,
    ClientService,
    ClientContextGuard,
    ClientNotifications,
    ReaderService,
    DiscoveryService,
    StaffService,
    {
      provide: StoragePort,
      useFactory: () => new LocalStorage(undefined, uploadLimit()),
    },
    PrismaService,
    EnvironmentAdministrator,
    IdentityService,
    AuthSettings,
    PermissionService,
    OrganisationService,
    TeamService,
    MfaService,
    {
      provide: MailPort,
      inject: [AuthSettings],
      useFactory: (config: AuthSettings) =>
        config.values.MAIL_TRANSPORT === "disabled"
          ? new DisabledMail()
          : config.values.MAIL_TRANSPORT === "brevo"
          ? new BrevoMail(config.values.BREVO_API_KEY!, config.values.MAIL_FROM!)
          : config.values.MAIL_TRANSPORT === "resend"
          ? new ResendMail(config.values.RESEND_API_KEY!, config.values.MAIL_FROM!)
          : config.values.MAIL_TRANSPORT === "local-outbox"
          ? new LocalOutbox()
          : new TestMailbox(),
    },
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_FILTER, useClass: SafeErrorFilter },
  ],
})
export class AppModule {}
