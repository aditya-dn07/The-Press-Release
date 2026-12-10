import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query, Req, Res } from '@nestjs/common';
import type {ServerResponse} from 'node:http';
import {z} from 'zod';
import type {AuthRequest} from '../auth/http-security.js';
import {AuthSettings} from '../auth/settings.js';
import {ReaderService} from './reader.service.js';
const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160);
const type=z.enum(['company','industry','location']);
const password=z.string().min(1).max(256);
function parse<T>(schema:z.ZodType<T>,body:unknown){const r=schema.safeParse(body);if(!r.success)throw new BadRequestException();return r.data;}
const page=z.strictObject({page:z.string().max(256).optional()});
const empty=z.strictObject({});
@Controller('reader')
export class ReaderController{
  constructor(private readonly reader:ReaderService,private readonly settings:AuthSettings){}
  @Get('profile') profile(@Req() r:AuthRequest){return this.reader.profile(r.subject);}
  @Patch('profile') update(@Req() r:AuthRequest,@Body() b:unknown){const p=parse(z.strictObject({name:z.string().trim().min(1).max(120),region:slug.nullable()}),b);return this.reader.updateProfile(r.subject,p.name,p.region);}
  @Get('options') options(){return this.reader.options();}
  @Get('counts') counts(@Req() r:AuthRequest){return this.reader.counts(r.subject);}
  @Get('saved') saved(@Req() r:AuthRequest,@Query() q:unknown){return this.reader.saved(r.subject,parse(page,q).page);}
  @Post('saved/lookup') lookup(@Req() r:AuthRequest,@Body() b:unknown){return this.reader.lookup(r.subject,parse(z.strictObject({releases:z.array(slug).max(50)}),b).releases);}
  @Put('saved/:slug') @HttpCode(204) save(@Req() r:AuthRequest,@Param('slug') s:string,@Body() b:unknown){parse(empty,b??{});return this.reader.save(r.subject,parse(slug,s));}
  @Delete('saved/:slug') @HttpCode(204) remove(@Req() r:AuthRequest,@Param('slug') s:string,@Body() b:unknown){parse(empty,b??{});return this.reader.remove(r.subject,parse(slug,s));}
  @Delete('saved-reference/:ref') @HttpCode(204) removeReference(@Req() r:AuthRequest,@Param('ref') ref:string,@Body() b:unknown){parse(empty,b??{});return this.reader.remove(r.subject,ref,true);}
  @Get('follows') follows(@Req() r:AuthRequest){return this.reader.follows(r.subject);}
  @Put('follows/:type/:slug') @HttpCode(204) follow(@Req() r:AuthRequest,@Param('type') t:string,@Param('slug') s:string,@Body() b:unknown){parse(empty,b??{});return this.reader.follow(r.subject,parse(type,t),parse(slug,s));}
  @Delete('follows/:type/:slug') @HttpCode(204) unfollow(@Req() r:AuthRequest,@Param('type') t:string,@Param('slug') s:string,@Body() b:unknown){parse(empty,b??{});return this.reader.unfollow(r.subject,parse(type,t),parse(slug,s));}
  @Delete('follow-reference/:type/:ref') @HttpCode(204) unfollowReference(@Req() r:AuthRequest,@Param('type') t:string,@Param('ref') ref:string,@Body() b:unknown){parse(empty,b??{});return this.reader.unfollow(r.subject,parse(type,t),ref,true);}
  @Get('preferences') preferences(@Req() r:AuthRequest){return this.reader.preferences(r.subject);}
  @Patch('preferences') preferencesUpdate(@Req() r:AuthRequest,@Body() b:unknown){return this.reader.updatePreferences(r.subject,parse(z.strictObject({topics:z.array(slug).max(50).refine(a=>new Set(a).size===a.length),alertFrequency:z.enum(['off','daily','weekly']),newsletterOptIn:z.boolean()}),b));}
  @Get('feed') feed(@Req() r:AuthRequest,@Query() q:unknown){return this.reader.feed(r.subject,parse(page,q).page);}
  @Post('export') export(@Req() r:AuthRequest,@Body() b:unknown,@Res({passthrough:true}) res:ServerResponse){
    const p=parse(z.strictObject({password}),b);res.setHeader('Content-Disposition','attachment; filename="reader-data.json"');res.setHeader('Cache-Control','no-store');return this.reader.export(r.subject,p.password);
  }
  @Post('delete') @HttpCode(204) async delete(@Req() r:AuthRequest,@Body() b:unknown,@Res({passthrough:true}) res:ServerResponse){
    const p=parse(z.strictObject({password,confirmation:z.literal('DELETE MY ACCOUNT')}),b);await this.reader.delete(r.subject,p.password);res.setHeader('Set-Cookie',this.settings.cookie('',true));
  }
  @Post('sessions/revoke-others') @HttpCode(204) others(@Req() r:AuthRequest,@Body() b:unknown){parse(empty,b??{});return this.reader.revokeOthers(r.subject);}
}
