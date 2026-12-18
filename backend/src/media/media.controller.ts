import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { ServerResponse } from "node:http";
import { z } from "zod";
import {
  ClientContextGuard,
  type ClientRequest,
} from "../client/context.guard.js";
import { ReleaseError } from "../releases/errors.js";
import { MediaService } from "./media.service.js";
import { readUpload } from "./multipart.js";
import { mediaLimits } from "./policy.js";
const revision = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const id = (value: string) => {
  if (!z.uuid().safeParse(value).success) throw new NotFoundException();
  return value;
};
function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const v = schema.safeParse(body);
  if (!v.success)
    throw new ReleaseError(400, {
      code: "validation_failed",
      message: "Check the media fields.",
      fields: Object.fromEntries(
        v.error.issues.map((x) => [x.path.join(".") || "form", x.message]),
      ),
    });
  return v.data;
}
const text = (max: number) => z.string().trim().max(max);
@Controller("client")
@UseGuards(ClientContextGuard)
export class MediaController {
  constructor(private readonly media: MediaService) {}
  @Get("media/usage") usage(@Req() r: ClientRequest) {
    return this.media.usageFor(r.subject);
  }
  @Get("releases/:id/media") list(
    @Req() r: ClientRequest,
    @Param("id") value: string,
  ) {
    return this.media.list(r.subject, id(value));
  }
  @Post("releases/:id/media") upload(
    @Req() r: ClientRequest,
    @Param("id") value: string,
  ) {
    return this.media.upload(r.subject, id(value), () => readUpload(r));
  }
  @Post("releases/:id/media/:assetId/restore") restore(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Param("assetId") asset: string,
  ) {
    return this.media.restore(r.subject, id(value), id(asset), () => readUpload(r, "restore"));
  }
  @Patch("releases/:id/media/order") order(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    return this.media.change(
      r.subject,
      id(value),
      parse(
        z.strictObject({
          revision,
          order: z.array(z.uuid()).max(mediaLimits.images),
        }),
        b,
      ),
      "order",
    );
  }
  @Patch("releases/:id/media/hero") hero(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    return this.media.change(
      r.subject,
      id(value),
      parse(z.strictObject({ revision, hero: z.uuid() }), b),
      "hero",
    );
  }
  @Patch("releases/:id/media/social") social(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    return this.media.change(
      r.subject,
      id(value),
      parse(z.strictObject({ revision, social: z.uuid().nullable() }), b),
      "social",
    );
  }
  @Patch("releases/:id/media/video") video(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Body() b: unknown,
  ) {
    return this.media.change(
      r.subject,
      id(value),
      parse(
        z.strictObject({ revision, video: text(mediaLimits.videoLength) }),
        b,
      ),
      "video",
    );
  }
  @Patch("releases/:id/media/:assetId") metadata(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Param("assetId") asset: string,
    @Body() b: unknown,
  ) {
    return this.media.change(
      r.subject,
      id(value),
      {
        ...parse(
          z.strictObject({
            revision,
            altText: text(mediaLimits.alt).optional(),
            caption: text(mediaLimits.caption).optional(),
            credit: text(mediaLimits.credit).optional(),
          }),
          b,
        ),
        assetId: id(asset),
      },
      "metadata",
    );
  }
  @Delete("releases/:id/media/:assetId") remove(
    @Req() r: ClientRequest,
    @Param("id") value: string,
    @Param("assetId") asset: string,
    @Body() b: unknown,
  ) {
    return this.media.change(
      r.subject,
      id(value),
      { ...parse(z.strictObject({ revision }), b), assetId: id(asset) },
      "delete",
    );
  }
  @Get("media/:assetId/:variant") async file(
    @Req() r: ClientRequest,
    @Param("assetId") asset: string,
    @Param("variant") variant: string,
    @Res() res: ServerResponse,
  ) {
    if (!["thumb", "hero", "social", "logo"].includes(variant))
      throw new NotFoundException();
    const file = await this.media.file(r.subject, id(asset), variant);
    res.writeHead(200, {
      "Content-Type": file.mime,
      "Content-Length": file.bytes.length,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": 'inline; filename="image.webp"',
    });
    res.end(file.bytes);
  }
}
