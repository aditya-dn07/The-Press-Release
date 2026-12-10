import { HttpException } from "@nestjs/common";
export class ReleaseError extends HttpException {
  constructor(
    status: number,
    public readonly details: {
      code: string;
      message: string;
      fields?: Record<string, string>;
      current?: unknown;
    },
  ) {
    super(details.message, status);
  }
}
