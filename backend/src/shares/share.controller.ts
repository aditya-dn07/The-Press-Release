import { shareLimits } from "../media/policy.js";
import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Req,
  Res,
  UseGuards,
  NotFoundException,
} from "@nestjs/common";
import type { ServerResponse } from "node:http";
import { z } from "zod";
import {
  ClientContextGuard,
  type ClientRequest,
} from "../client/context.guard.js";
import { Public } from "../auth/http-security.js";
import { ShareService } from "./share.service.js";
import { shareHeaders, shareMissing } from "./security.js";
import { signedClientAddress } from '../gateway.js';
import { PreviewTickets } from './preview-tickets.js';
const uuid = (s: string) => {
  if (!z.uuid().safeParse(s).success) throw new NotFoundException();
  return s;
};
@Controller("client/releases/:id/shares")
@UseGuards(ClientContextGuard)
export class ShareController {
  constructor(private readonly shares: ShareService) {}
  @Get() list(@Req() r: ClientRequest, @Param("id") id: string) {
    return this.shares.list(r.subject, uuid(id));
  }
  @Post() create(
    @Req() r: ClientRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const v = z
      .strictObject({
        hours: z
          .number()
          .refine((n) => shareLimits.hours.includes(n))
          .default(shareLimits.defaultHours),
      })
      .safeParse(body);
    if (!v.success) throw new NotFoundException();
    return this.shares.create(r.subject, uuid(id), v.data.hours);
  }
  @Post(":link/revoke") revoke(
    @Req() r: ClientRequest,
    @Param("id") id: string,
    @Param("link") link: string,
    @Body() body: unknown,
  ) {
    if (!z.strictObject({}).safeParse(body).success)
      throw new NotFoundException();
    return this.shares.revoke(r.subject, uuid(id), uuid(link));
  }
}
@Public()
@Controller("preview")
export class PreviewController {
  constructor(private readonly shares: ShareService, private readonly tickets: PreviewTickets) {}
  @Get(':token/ticket') async ticket(@Req() req: ClientRequest, @Param('token') token: string, @Res() res: ServerResponse) {
    let result: { ticket: string } | null = null;
    try {
      const client = signedClientAddress(req);
      if (client && !Object.keys(req.query ?? {}).length) {
        const data = await this.shares.page(token);
        if (data) result = { ticket: await this.tickets.put(data, client) };
      }
    } catch { /* Only the authenticated gateway may obtain a render ticket. */ }
    res.writeHead(result ? 200 : 404, { ...shareHeaders, 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result ?? shareMissing));
  }
  @Get(":token") async page(
    @Req() r: ClientRequest,
    @Param("token") token: string,
    @Res() res: ServerResponse,
  ) {
    let data: unknown = null;
    try {
      if (!Object.keys(r.query ?? {}).length)
        data = await this.shares.page(token);
    } catch {
      /* No capability or ORM error is logged. */
    }
    res.writeHead(data ? 200 : 404, {
      ...shareHeaders,
      "Content-Type": "application/json",
    });
    res.end(JSON.stringify(data ?? shareMissing));
  }
  @Get(":token/media/:ref/:variant") async media(
    @Req() r: ClientRequest,
    @Param("token") token: string,
    @Param("ref") ref: string,
    @Param("variant") variant: string,
    @Res() res: ServerResponse,
  ) {
    let file: null | Awaited<ReturnType<ShareService["media"]>> = null;
    try {
      if (!Object.keys(r.query ?? {}).length)
        file = await this.shares.media(token, ref, variant);
    } catch {
      /* Generic response only. */
    }
    res.writeHead(file ? 200 : 404, {
      ...shareHeaders,
      "Content-Type": file?.mime ?? "application/json",
      ...(file
        ? { "Content-Disposition": 'inline; filename="image.webp"' }
        : {}),
    });
    res.end(file?.bytes ?? JSON.stringify(shareMissing));
  }
}
