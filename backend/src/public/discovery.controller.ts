import {publicFigures} from "../editorial/cms-images.js";
import {catalog,pageKey,publicCopy} from '../editorial/content.js';
import {parse} from '../editorial/contracts.js';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../auth/http-security.js';
import { readConfig } from '../config.js';
import { DiscoveryService } from './discovery.service.js';
import { PrismaService } from '../prisma.service.js';

@Public()
@Controller('public')
export class DiscoveryController {
  constructor(private readonly service: DiscoveryService,private readonly db:PrismaService) {}
  @Get('pages/:key') async page(@Param('key')key:string){
    return {value:await publicCopy(this.db,parse(pageKey,key))};
  }
  @Get('packages') async packages(){
    if(process.env.PUBLIC_PRICING!=='true')return [];
    return (await catalog(this.db)).filter(p=>p.active&&p.priceCents!==null).map(p=>({
      name:p.name,priceCents:p.priceCents,storageMb:p.storageMb,members:p.members,submissions:p.submissions
    }));
  }
  @Get('home') async home(){
    const doc=await this.db.editorialDocument.findUnique({where:{key:'home'}});
    return {sections:doc?JSON.parse(doc.body):null};
  }
  @Get('guidelines') async guidelines(){
    const doc=await this.db.editorialDocument.findUnique({where:{key:"guidelines"},select:{body:true,rich:true,revision:true,updatedAt:true}});
    return doc?{...doc,...(doc.rich?await publicFigures(this.db,"guidelines",doc.revision):{})}:{body:null,revision:0,updatedAt:null};
  }
  @Get('edition') edition() { return {demo:readConfig(process.env).showDemo}; }
  @Get('feed') feed(@Query() query:Record<string,unknown>){return this.service.list(query,undefined,true);}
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
