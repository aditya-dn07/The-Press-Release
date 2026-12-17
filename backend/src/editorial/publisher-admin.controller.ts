import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import type { AuthRequest } from '../auth/http-security.js';
import { RequirePermission } from '../permissions/permission.guard.js';
import { parse, uuid } from './contracts.js';
import { PublisherAdminService } from './publisher-admin.service.js';

@Controller('admin')
export class PublisherAdminController {
  constructor(private readonly service: PublisherAdminService) {}

  @Get('publishers') @RequirePermission('publisher.manage')
  publishers(@Req() req: AuthRequest, @Query() query: unknown) {
    return this.service.publishers(req.subject, query);
  }

  @Post('publishers') @RequirePermission('org.verify')
  create(@Req() req: AuthRequest, @Body() body: unknown) {
    return this.service.create(req.subject, body);
  }

  @Get('articles') @RequirePermission('article.manage')
  articles(@Req() req: AuthRequest, @Query() query: unknown) {
    return this.service.articles(req.subject, query);
  }

  @Get('articles/:id') @RequirePermission('article.manage')
  read(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.service.read(req.subject, parse(uuid, id));
  }

  @Patch('articles/:id') @RequirePermission('article.manage')
  edit(@Req() req: AuthRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.edit(req.subject, parse(uuid, id), body);
  }
}
