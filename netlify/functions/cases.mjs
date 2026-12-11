import {getStore} from "@netlify/blobs";
import {randomBytes, timingSafeEqual,createHash} from "node:crypto";
const hash=s=>createHash("sha256").update(s).digest();
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
export default async function(request){
 const url=new URL(request.url), share=url.searchParams.get("share");
 const links=getStore({name:"comparisons",consistency:"strong"});
 if(share && request.method==="GET"){
   if(!/^[a-f0-9]{64}$/.test(share))return reply("Invalid link",404);
   const data=await links.get(hash(share).toString("hex"),{type:"json"});
   return data && Date.now()<data.expires?reply(data):reply("Link expired or unavailable",404);
 }
 const verifier=process.env.COORDINATOR_PASSWORD_HASH || "";
 const authorization=request.headers.get("authorization") || "";
 if(!/^[a-f0-9]{64}$/.test(verifier) || !authorization.startsWith("Bearer ") ||
    !timingSafeEqual(hash(authorization.slice(7)),Buffer.from(verifier,"hex")))return reply("Coordinator sign-in required",401);
 const cases=getStore({name:"enquiries",consistency:"strong"}), updates=getStore({name:"case-updates",consistency:"strong"});
 if(request.method==="GET"){
  const {blobs}=await cases.list();
  return reply(await Promise.all(blobs.map(async ({key})=>({...await cases.get(key,{type:"json"}),...await updates.get(key,{type:"json"})}))));
 }
 if(request.method!=="POST")return reply("Method unavailable",405);
 const {id,owner,next,due,status,quotes,publish}=await request.json();
 if(typeof id!=="string" || !await cases.get(id))return reply("Unknown case",404);
 if(!Array.isArray(quotes)||quotes.length!==2||![owner,next,due,status,...quotes.flatMap(q=>[q.hospital,q.treatment,q.travel,q.stay,q.includes,q.excludes,q.followup,q.valid])].every(x=>typeof x==="string"&&x.length<=2000))return reply("Invalid fields",400);
 if(publish && quotes.some(q=>!q.hospital.trim()||q.treatment===""))return reply("Enter both hospital names and treatment estimates first",400);
 await updates.setJSON(id,{owner,next,due,status,quotes});
 if(!publish)return reply({saved:true});
 const token=randomBytes(32).toString("hex"),expires=Date.now()+7*86400000;
 await links.setJSON(hash(token).toString("hex"),{quotes,expires});
 return reply({token,expires});
}
