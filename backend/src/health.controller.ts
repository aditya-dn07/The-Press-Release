import { Controller, Get, Header, ServiceUnavailableException } from '@nestjs/common';
import { readConfig } from './config.js';
import { checkRedis } from './redis-health.js';
import { Public } from './auth/http-security.js';
import { PrismaService } from './prisma.service.js';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly db: PrismaService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  live() {
    return { status: 'ok' };
  }

  @Get('ready')
  @Header('Cache-Control', 'no-store')
  async ready() {
    try {
      await Promise.all([this.db.$queryRaw`SELECT 1`, checkRedis(readConfig(process.env).redisUrl)]);
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException({ status: 'degraded' });
    }
  }
}
