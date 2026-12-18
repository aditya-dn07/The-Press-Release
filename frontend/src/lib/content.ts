import type {Rich,Figure} from "../../../backend/src/releases/format";
export const pages={
  'how-it-works':'How it works','why-us':'Why us',faqs:'FAQs',guidelines:'Editorial Guidelines',terms:'Terms',privacy:'Privacy',pricing:'Pricing'
};
export type Question={question:string;answer:string;answerRich?:Rich};
export type Group={name:string;questions:Question[]};
export type Copy={images?:Figure[];title:string;intro:string;body:string;bodyRich?:Rich;groups:Group[]};
export type SiteLink={label:string;href:string};
export type Site={name:string;description:string;logo:string;og:string;favicon:string;contact:string;banner:string;index:boolean;sitemap:boolean;footer:SiteLink[];social:SiteLink[]};
export const defaults:Site={name:'The Press Release',description:'Read press releases from across New Zealand.',logo:'/assets/logo-tpr.png',favicon:'/assets/favicon.png',og:'',contact:'',banner:'',index:true,sitemap:true,footer:[],social:[]};
export type Revision<T>={revision:number;published:number;canPublish:boolean;usingOriginal:boolean;canRestoreOriginal:boolean;value:T|null;history:{images?:Figure[];revision:number;date:string;value:T|null}[]};
export type Plan={name:string;priceCents:number|null;storageMb:number;members:number;submissions:number};
export type Package=Plan&{id:string;code:string;active:boolean;assigned:number};
