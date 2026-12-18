import busboy from "busboy";
import type { IncomingMessage } from "node:http";
import { NotFoundException } from "@nestjs/common";
import { ReleaseError } from "../releases/errors.js";
import { mediaLimits, uploadLimit } from "./policy.js";
export async function readUpload(
  req: IncomingMessage,
  requireRevision: boolean | "cms" | "restore" = true,
): Promise<{ bytes: Buffer; revision: number; fields: Record<string,string> }> {
  const cms = requireRevision === "cms", revisionRequired = requireRevision === true;
  const restore = requireRevision === "restore";
  const allowed = restore ? [] : cms ? ["rights","altText","caption","credit"] : revisionRequired ? ["revision","rights"] : ["rights"];
  const max = uploadLimit(),
    totalMax = max + mediaLimits.multipartOverhead;
  const invalid = (status = 400) =>
    new ReleaseError(status, {
      code: status === 413 ? "too_large" : "invalid_upload",
      message:
        restore ? "Choose the original image file." : cms ? "Send one image with alternative text and accept the rights declaration." : "Send one image, the current revision and the accepted rights declaration.",
    });
  const length = req.headers["content-length"];
  if (length && (!/^\d+$/.test(length) || Number(length) > totalMax)) {
    req.resume();
    throw invalid(413);
  }
  return new Promise((resolve, reject) => {
    let parser: ReturnType<typeof busboy>;
    try {
      parser = busboy({
        headers: req.headers,
        limits: {
          fileSize: max + 1,
          files: 1,
          fields: cms ? 4 : 3,
          parts: cms ? 6 : 5,
          fieldSize: cms ? 1024 : 100,
          fieldNameSize: 50,
          headerPairs: 30,
        },
      });
    } catch {
      req.resume();
      reject(invalid());
      return;
    }
    let error: unknown,
      bytes: Buffer | undefined,
      files = 0,
      total = 0;
    const fields: Record<string, string> = {};
    const stop = (e: unknown) => {
      error ??= e;
    };
    const count = (chunk: Buffer) => {
      total += chunk.length;
      if (total > totalMax) {
        req.unpipe(parser);
        parser.destroy(invalid(413));
        req.resume();
      }
    };
    req.on("data", count);
    parser.on("file", (name, stream) => {
      files++;
      if (name !== "file") stop(invalid());
      const chunks: Buffer[] = [];
      let received = 0;
      stream.on("limit", () => {
        stop(invalid(413));
        chunks.length = 0;
      });
      stream.on("data", (chunk: Buffer) => {
        received += chunk.length;
        if (received > max) {
          stop(invalid(413));
          chunks.length = 0;
        }
        if (!error) chunks.push(chunk);
      });
      stream.on("error", stop);
      stream.on("end", () => {
        if (!error) bytes = Buffer.concat(chunks);
      });
    });
    parser.on("field", (name, value, info) => {
      if (/^(organisationId|organizationId|orgId|userId)$/i.test(name))
        stop(new NotFoundException());
      if (
        !allowed.includes(
          name,
        ) ||
        name in fields ||
        info.valueTruncated ||
        info.nameTruncated
      )
        stop(invalid());
      fields[name] = value;
    });
    for (const event of ["filesLimit", "fieldsLimit", "partsLimit"] as const)
      parser.on(event, () => stop(invalid()));
    const cleanup = () => {
      req.off("data", count);
      req.off("aborted", abort);
    };
    const abort = () => {
      parser.destroy();
      cleanup();
      reject(invalid());
    };
    req.once("aborted", abort);
    parser.once("error", (e) => {
      cleanup();
      reject(e instanceof ReleaseError ? e : invalid());
    });
    parser.once("close", () => {
      cleanup();
      if (error) reject(error);
      else if (
        files !== 1 ||
        !bytes?.length ||
        (!restore && fields.rights !== "true") ||
        (revisionRequired &&
          (!/^(0|[1-9]\d*)$/.test(fields.revision ?? "") ||
            !Number.isSafeInteger(Number(fields.revision))))
      )
        reject(invalid());
      else
        resolve({
          bytes,
          fields,
          revision: revisionRequired ? Number(fields.revision) : 0,
        });
    });
    req.pipe(parser);
  });
}
