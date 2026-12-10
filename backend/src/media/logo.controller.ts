import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Req,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";
import { z } from "zod";
import {
  ClientContextGuard,
  OwnerOnly,
  type ClientRequest,
} from "../client/context.guard.js";
import { readUpload } from "./multipart.js";
import { LogoService } from "./logo.service.js";
@Controller("client/logo")
@UseGuards(ClientContextGuard)
export class LogoController {
  constructor(private readonly logo: LogoService) {}
  @Get() get(@Req() r: ClientRequest) {
    return this.logo.get(r.subject);
  }
  @Post() @OwnerOnly() upload(@Req() r: ClientRequest) {
    return this.logo.upload(r.subject, () => readUpload(r, false));
  }
  @Delete() @OwnerOnly() remove(@Req() r: ClientRequest, @Body() b: unknown) {
    if (!z.strictObject({}).safeParse(b).success)
      throw new BadRequestException();
    return this.logo.remove(r.subject);
  }
}
