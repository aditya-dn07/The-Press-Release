import { Controller, Get, Param, Req, Res } from "@nestjs/common";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Public } from "../auth/http-security.js";
import { PublicMediaService } from "./media.service.js";
export const missingMedia = {
  code: "not_found",
  message: "Resource unavailable",
};
@Public()
@Controller("public/media")
export class PublicMediaController {
  constructor(private readonly media: PublicMediaService) {}
  @Get(":publicId/:variant") async get(
    @Param("publicId") id: string,
    @Param("variant") variant: string,
    @Req() req: IncomingMessage,
    @Res() res: ServerResponse,
  ) {
    const file = await this.media.file(id, variant);
    const common = {
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "cross-origin",
    };
    if (!file) {
      res.writeHead(404, {
        ...common,
        "Cache-Control": "no-store",
        "Content-Type": "application/json",
      });
      res.end(JSON.stringify(missingMedia));
      return;
    }
    const matches = req.headers["if-none-match"]
      ?.split(",")
      .some(
        (t) => t.trim() === "*" || t.trim().replace(/^W\//, "") === file.etag,
      );
    res.writeHead(matches ? 304 : 200, {
      ...common,
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Content-Type": file.mime,
      ETag: file.etag,
      "Content-Disposition": 'inline; filename="image.webp"',
      ...(!matches ? { "Content-Length": file.bytes.length } : {}),
    });
    res.end(matches ? undefined : file.bytes);
  }
}
