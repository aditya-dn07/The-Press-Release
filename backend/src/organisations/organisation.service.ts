import {ensureLaunch} from '../releases/entitlements.js';
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ClientNotifications } from '../client/notifications.service.js';
import { decideOrganisation } from '../client/decision.js';
import { ClientService } from '../client/client.service.js';
import { PUBLISHER_TERMS_VERSION } from '../client/contracts.js';
import type { OrganisationVerification } from '../generated/prisma/client.js';
import type { Subject } from '../auth/identity.service.js';
import { PermissionService } from '../permissions/permission.service.js';
import { PrismaService } from '../prisma.service.js';

const summary = { id: true, name: true, verificationStatus: true } as const;

@Injectable()
export class OrganisationService {
  constructor(private readonly db: PrismaService, private readonly permissions: PermissionService, private readonly notifications:ClientNotifications, private readonly client:ClientService) {}

  create(subject: Subject, name: string, creationKey: string, details:{acceptTerms:true;legalName:string|null;website:string|null;industry:string|null;region:string|null}) {

    return this.db.$transaction(async tx => {
      await this.permissions.lockActor(tx, subject);
      await this.permissions.require(subject, 'publisher.activate', tx);
      const prior = await tx.organisation.findUnique({ where: { createdBy_creationKey: { createdBy: subject.userId, creationKey } } });
      if (prior) {
        await this.permissions.organisation(subject, prior.id, 'org.profile', tx);
        if (prior.name !== name || prior.legalName!==details.legalName || prior.website!==details.website || prior.industrySlug!==details.industry || prior.regionSlug!==details.region) throw new ConflictException();
        return { id: prior.id, name: prior.name, verificationStatus: prior.verificationStatus };
      }
      this.client.budget(subject.userId,true);
      if(await tx.organisationMembership.count({where:{userId:subject.userId,revokedAt:null}}))throw new ConflictException();
      await this.client.taxonomy(tx,details);
      const organisation = await tx.organisation.create({ data: { name, createdBy: subject.userId, creationKey,slug:this.client.newSlug(name),
        verificationStatus:'unverified',legalName:details.legalName,website:details.website,industrySlug:details.industry,regionSlug:details.region,
        memberships: { create: { userId: subject.userId, role: 'client_owner' } } }, select: summary });
      await ensureLaunch(tx,organisation.id);
      await tx.auditEvent.create({ data: { action: 'organisation_created', actor: subject.userId, object: organisation.id, organisationId: organisation.id } });
      await tx.auditEvent.create({data:{action:'publisher_terms_accepted',actor:subject.userId,object:organisation.id,organisationId:organisation.id,
        newValues:{version:PUBLISHER_TERMS_VERSION,accepted:true}}});
      return organisation;
    });
  }

  async get(subject: Subject, organisationId: string) {
    return this.db.$transaction(async tx => {
      const scope = await this.permissions.organisation(subject, organisationId, 'org.profile', tx);
      const organisation = await tx.organisation.findFirst({ where: { id: scope.organisationId }, select: summary });
      if (!organisation) throw new NotFoundException();
      return organisation;
    });
  }

  async verify(subject: Subject, organisationId: string, status: OrganisationVerification, note: string, reason?: string) {
    const result=await this.db.$transaction(async tx=>{
      const session=await this.permissions.lockActor(tx,subject);
      await this.permissions.require(subject,'org.verify',tx);
      const org=await tx.organisation.findUnique({where:{id:organisationId}});
      if(!org)throw new NotFoundException();
      if(org.createdBy===subject.userId||session.user.memberships.some(m=>m.organisationId===organisationId&&m.role==='client_owner'))throw new ForbiddenException();
      return decideOrganisation(tx,this.notifications,organisationId,status,note,subject.userId,reason);
    });
    await this.notifications.flush(organisationId);
    return result;
  }
}
