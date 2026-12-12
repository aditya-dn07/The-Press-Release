import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { createHash } from 'node:crypto';
import { AppModule } from '../app.module.js';
import { PrismaService } from '../prisma.service.js';
import { PublicationService } from './publication.service.js';
import { ClientNotifications } from '../client/notifications.service.js';
import { readConfig } from '../config.js';
const config=readConfig(process.env);
if (!config.redisUrl) throw new Error('Publication worker requires Redis');
const connection=new Redis(config.redisUrl.href,{maxRetriesPerRequest:null});
connection.on('error',()=>process.stderr.write('Worker Redis connection unavailable.\n'));
// Isolate queues for disposable databases as well as separate environments.
const prefix='tpr-'+createHash('sha256').update(new URL(config.databaseUrl).pathname).digest('hex').slice(0,16);
const app=await NestFactory.createApplicationContext(AppModule,{logger:['error','warn']});
const db=app.get(PrismaService),publication=app.get(PublicationService),notifications=app.get(ClientNotifications);
const queue=new Queue('publication',{connection,prefix});
queue.on('error',()=>process.stderr.write('Publication queue unavailable.\n'));
const worker=new Worker('publication',async job=>{await publication.execute(String(job.data.id));},{connection,prefix,concurrency:4});
worker.on('error',()=>process.stderr.write('Publication queue connection failed; reconciliation will retry.\n'));
worker.on('failed',async job=>{
  if(job)await db.publishJob.updateMany({where:{id:String(job.data.id),state:'pending'},data:{attempts:{increment:1},error:'Publication attempt failed; retry pending'}}).catch(()=>undefined);
});
let stopping=false, running:Promise<void>|undefined;
async function reconcile(){
  const jobs=await db.publishJob.findMany({where:{state:'pending'},orderBy:{scheduledAt:'asc'},take:1000});
  for(const row of jobs) {
    const old=await queue.getJob(row.id);
    if(old && await old.isFailed())await old.retry();
    else if(!old)await queue.add('publish',{id:row.id},{jobId:row.id,delay:Math.max(0,+row.scheduledAt-Date.now()),attempts:5,backoff:{type:'exponential',delay:1000},removeOnComplete:{age:3600,count:1000},removeOnFail:{age:86400,count:1000}});
  }
  const orgs=await db.notification.findMany({where:{state:{in:['pending','failed','sending']},attempts:{lt:5},organisationId:{not:null}},distinct:['organisationId'],select:{organisationId:true},take:100});
  for(const org of orgs)await notifications.flush(org.organisationId!);
}
const tick=()=>{if(!stopping&&!running)running=reconcile().catch(()=>{process.stderr.write('Worker reconciliation failed; persisted work retained.\n');}).finally(()=>{running=undefined;});};
tick();const timer=setInterval(tick,2000);
async function shutdown(){if(stopping)return;stopping=true;clearInterval(timer);await running;await worker.close();await queue.close();await connection.quit();await app.close();}
process.on('SIGINT',()=>void shutdown());process.on('SIGTERM',()=>void shutdown());
process.stdout.write('Publication worker ready\n');
