import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import {
  ClientContextGuard,
  ClientQueries,
  type ClientRequest,
} from "../client/context.guard.js";
import { ReleaseService } from "./release.service.js";
import { patchInput, submitInput, actionInput } from "./contracts.js";
import { ReleaseError } from "./errors.js";
function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const r = schema.safeParse(body);
  if (!r.success)
    throw new ReleaseError(400, {
      code: "validation_failed",
      message: "Check the highlighted release fields.",
      fields: Object.fromEntries(
        r.error.issues.map((x) => [x.path.join(".") || "form", x.message]),
      ),
    });
  return r.data;
}
function id(value: string) {
  if (!z.uuid().safeParse(value).success) throw new NotFoundException();
  return value;
}
@Controller("client/releases")
@UseGuards(ClientContextGuard)
export class ReleaseController {
  constructor(private readonly service: ReleaseService) {}
  @Get() @ClientQueries("q", "status", "page") list(
    @Req() r: ClientRequest,
    @Query() q: unknown,
  ) {
    return this.service.list(r.subject, q);
  }
  @Post() create(@Req() r: ClientRequest, @Body() b: unknown) {
    parse(z.strictObject({}), b);
    return this.service.create(r.subject);
  }
  @Get("entitlements") entitlements(@Req() r: ClientRequest) {
    return this.service.entitlements(r.subject);
  }
  @Get("options") options(@Req() r: ClientRequest) {
    return this.service.options(r.subject);
  }
  @Get(":id") get(@Req() r: ClientRequest, @Param("id") value: string) {
    return this.service.get(r.subject, id(value));
  }
  @Get(":id/preview") preview(
    @Req() r: ClientRequest,
    @Param("id") value: string,
  ) {
    return this.service.get(r.subject, id(value));
  }
  @Patch(":id") patch(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    return this.service.patch(r.subject, id(value), parse(patchInput, b));
  }
  @Delete(":id") remove(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    return this.service.remove(
      r.subject,
      id(value),
      parse(actionInput, b).revision,
    );
  }
  @Post(":id/duplicate") duplicate(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    parse(z.strictObject({}), b);
    return this.service.duplicate(r.subject, id(value));
  }
  @Post(":id/submit") submit(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    const p = parse(submitInput, b);
    return this.service.transition(
      r.subject,
      id(value),
      p.revision,
      "submit",
      p.declarations,
    );
  }
  @Post(":id/recall") recall(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    return this.service.transition(
      r.subject,
      id(value),
      parse(actionInput, b).revision,
      "recall",
    );
  }
  @Post(":id/resubmit") resubmit(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    const p = parse(submitInput, b);
    return this.service.transition(
      r.subject,
      id(value),
      p.revision,
      "resubmit",
      p.declarations,
    );
  }
}
