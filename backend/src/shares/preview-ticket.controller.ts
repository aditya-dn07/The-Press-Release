import { Controller, Get, Param, Req, Res } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { Public, type AuthRequest } from '../auth/http-security.js';
import { signedClientAddress } from '../gateway.js';
import { shareHeaders, shareMissing } from './security.js';
import { PreviewTickets } from './preview-tickets.js';

@Public()
@Controller('internal/preview-ticket')
export class PreviewTicketController {
  constructor(private readonly tickets: PreviewTickets) {}
  @Get(':ticket')
  async take(@Req() req: AuthRequest & { query?: Record<string, unknown> }, @Param('ticket') ticket: string, @Res() res: ServerResponse) {
    let data: unknown = null;
    try {
      const client = signedClientAddress(req);
      if (client && !Object.keys(req.query ?? {}).length) data = await this.tickets.take(ticket, client);
    } catch { /* Never log credentials, tickets or preview data. */ }
    res.writeHead(data ? 200 : 404, { ...shareHeaders, 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data ?? shareMissing));
  }
}
