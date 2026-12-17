import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../auth/http-security.js';
import { readConfig } from '../config.js';
import { DiscoveryService } from './discovery.service.js';
import { PrismaService } from '../prisma.service.js';

@Public()
@Controller('public')
export class DiscoveryController {
  constructor(private readonly service: DiscoveryService,private readonly db:PrismaService) {}
  @Get('home') async home(){
    const doc=await this.db.editorialDocument.findUnique({where:{key:'home'}});
    return {sections:doc?JSON.parse(doc.body):null};
  }
  @Get('guidelines') async guidelines(){return await this.db.editorialDocument.findUnique({where:{key:'guidelines'},select:{body:true,revision:true,updatedAt:true}})??{body:null,revision:0,updatedAt:null};}
  @Get('edition') edition() { return {demo:readConfig(process.env).showDemo}; }
  @Get('releases') list(@Query() query: Record<string,unknown>) { return this.service.list(query); }
  @Get('releases/:slug') detail(@Param('slug') slug: string) { return this.service.detail(slug); }
  @Get('releases/:slug/related') related(@Param('slug') slug: string) { return this.service.related(slug); }
  @Get('featured') featured(@Query() query: Record<string,unknown>) { return this.service.list({...query,featured:'true'}); }
  @Get('industries') industries() { return this.service.industries(); }
  @Get('categories') categories(){return this.service.topics();}
  @Get('tags') tags(){return this.service.topics(true);}
  @Get('terms/:group/:slug') async term(@Param('group')group:string,@Param('slug')slug:string){return (await this.service.term(group,slug))??{};}
  @Get('locations') locations() { return this.service.locations(); }
  @Get('newsrooms') rooms() { return this.service.newsrooms(); }
  @Get('newsrooms/:slug') room(@Param('slug') slug: string,@Query() query: Record<string,unknown>) { return this.service.newsroom(slug,query); }
}
