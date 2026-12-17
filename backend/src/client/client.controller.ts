import {plainTextOnly} from "../releases/format.js";
import { richInput } from "../releases/rich-input.js";
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  ClientContextGuard,
  OptionalClient,
  OwnerOnly,
  type ClientRequest,
} from "./context.guard.js";
import { ClientService } from "./client.service.js";
import { OrganisationService } from "../organisations/organisation.service.js";
import { TeamService } from "../organisations/team.service.js";
import {
  contactInput,
  newsroomInput,
  profileInput,
  publisherInput,
  verificationInput,
  PUBLISHER_TERMS_VERSION,
  PUBLISHER_TERMS_WORDING,
} from "./contracts.js";
function parse<T>(schema: z.ZodType<T>, body: unknown) {
  const r = schema.safeParse(body);
  if (!r.success) throw new BadRequestException();
  return r.data;
}
const empty = z.strictObject({});
@Controller("client")
@UseGuards(ClientContextGuard)
export class ClientController {
  constructor(
    private readonly client: ClientService,
    private readonly organisations: OrganisationService,
    private readonly team: TeamService,
  ) {}
  @Get("context") @OptionalClient() context(@Req() r: ClientRequest) {
    return this.client.context(r.subject);
  }
  @Get("terms") @OptionalClient() terms() {
    return {
      version: PUBLISHER_TERMS_VERSION,
      wording: PUBLISHER_TERMS_WORDING,
    };
  }
  @Get("options") @OptionalClient() options() {
    return this.client.options();
  }
  @Post("start") @OptionalClient() start(
    @Req() r: ClientRequest,
    @Body() b: unknown,
  ) {
    const p = parse(publisherInput, b);
    return this.organisations.create(r.subject, p.name, randomUUID(), p);
  }
  @Get("dashboard") dashboard(@Req() r: ClientRequest) {
    return this.client.dashboard(r.subject);
  }
  @Get("organisation") @OwnerOnly() org(@Req() r: ClientRequest) {
    return this.client.organisation(r.subject);
  }
  @Patch("organisation") @OwnerOnly() update(
    @Req() r: ClientRequest,
    @Body() b: unknown,
  ) {
    const p = parse(
      profileInput.extend({
        confirmReverification: z.boolean().default(false),
      }),
      b,
    );
    return this.client.updateProfile(r.subject, p, p.confirmReverification);
  }
  @Get("verification") @OwnerOnly() verification(@Req() r: ClientRequest) {
    return this.client.verification(r.subject);
  }
  @Post("verification") @OwnerOnly() request(
    @Req() r: ClientRequest,
    @Body() b: unknown,
  ) {
    return this.client.requestVerification(
      r.subject,
      parse(verificationInput, b),
    );
  }
  @Get("team") @OwnerOnly() members(@Req() r: ClientRequest) {
    return this.client.members(r.subject);
  }
  @Get("invitations") @OwnerOnly() invites(@Req() r: ClientRequest) {
    return this.team.invitations(r.subject, r.client!.organisation.id);
  }
  @Post("invitations") @OwnerOnly() invite(
    @Req() r: ClientRequest,
    @Body() b: unknown,
  ) {
    return this.team.issue(
      r.subject,
      r.client!.organisation.id,
      parse(
        z.strictObject({
          email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
        }),
        b,
      ).email,
    );
  }
  @Delete("invitations/:id") @HttpCode(204) @OwnerOnly() revoke(
    @Req() r: ClientRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    parse(empty, b ?? {});
    return this.team.revokeInvitation(
      r.subject,
      r.client!.organisation.id,
      parse(z.uuid(), id),
    );
  }
  @Delete("members/:id") @HttpCode(204) @OwnerOnly() remove(
    @Req() r: ClientRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    parse(empty, b ?? {});
    return this.team.change(
      r.subject,
      r.client!.organisation.id,
      parse(z.uuid(), id),
    );
  }
  @Post("leave") @HttpCode(204) leave(
    @Req() r: ClientRequest,
    @Body() b: unknown,
  ) {
    parse(empty, b ?? {});
    return this.client.leave(r.subject);
  }
  @Get("contacts") contacts(@Req() r: ClientRequest) {
    return this.client.contacts(r.subject);
  }
  @Post("contacts") contact(@Req() r: ClientRequest, @Body() b: unknown) {
    return this.client.contact(r.subject, parse(contactInput, b));
  }
  @Patch("contacts/:id") edit(
    @Req() r: ClientRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    return this.client.contact(
      r.subject,
      parse(contactInput, b),
      parse(z.uuid(), id),
    );
  }
  @Delete("contacts/:id") @HttpCode(204) deleteContact(
    @Req() r: ClientRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    parse(empty, b ?? {});
    return this.client.removeContact(r.subject, parse(z.uuid(), id));
  }
  @Patch("boilerplate") boilerplate(
    @Req() r: ClientRequest,
    @Body() b: unknown,
  ) {
    return this.client.boilerplate(
      r.subject,
      parse(z.strictObject({ text: z.string().trim().max(1500).refine(plainTextOnly), rich:richInput("light",1500).optional() }), b),
    );
  }
  @Get("newsroom") @OwnerOnly() newsroom(@Req() r: ClientRequest) {
    return this.client.newsroom(r.subject);
  }
  @Patch("newsroom") @OwnerOnly() editNewsroom(
    @Req() r: ClientRequest,
    @Body() b: unknown,
  ) {
    const p = parse(
      newsroomInput.extend({
        confirmReverification: z.boolean().default(false),
      }),
      b,
    );
    return this.client.updateNewsroom(r.subject, p, p.confirmReverification);
  }
  @Get("notifications") notifications(@Req() r: ClientRequest) {
    return this.client.notificationsFor(r.subject);
  }
  @Post("notifications/read-all") readAll(
    @Req() r: ClientRequest,
    @Body() b: unknown,
  ) {
    parse(empty, b ?? {});
    return this.client.read(r.subject);
  }
  @Post("notifications/:id/read") read(
    @Req() r: ClientRequest,
    @Param("id") id: string,
    @Body() b: unknown,
  ) {
    parse(empty, b ?? {});
    return this.client.read(r.subject, parse(z.uuid(), id));
  }
}
