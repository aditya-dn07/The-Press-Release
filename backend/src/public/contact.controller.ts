import { BadRequestException, Body, Controller, HttpCode, Post } from '@nestjs/common';
import { z } from 'zod';
import { MailPort } from '../auth/mail.js';
import { Public } from '../auth/http-security.js';
import { readConfig } from '../config.js';

const enquiry = z.strictObject({name:z.string().trim().min(1).max(120),email:z.email().max(254),
  message:z.string().trim().min(10).max(4000),website:z.literal('').optional(),consent:z.literal(true)});
@Controller('contact')
export class ContactController {
  constructor(private readonly mail:MailPort) {}
  @Public() @Post() @HttpCode(204)
  async send(@Body() body:unknown) {
    const parsed=enquiry.safeParse(body);
    if(!parsed.success) throw new BadRequestException();
    const {name,email,message}=parsed.data;
    await this.mail.send({purpose:'contact',to:readConfig(process.env).contactRecipient,name,email,body:message});
  }
}
