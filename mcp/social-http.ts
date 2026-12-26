import type { IncomingMessage, ServerResponse } from "node:http";
import { callSocialTool, socialClient } from "./social.ts";
import { isObject } from "../src/lib/structuredData.ts";
import { socialError } from "../src/lib/social.ts";

const MAX_BODY = 8192;
const MAX_CONCURRENT = 8;

/** Explicit local preview only. No route is deployed with the static site.
 * No credentials in the browser; reject non-loopback, cross-origin and
 * DNS-rebound traffic before reading input or contacting Monid.
 */
export function createSocialMiddleware() {
  let active = 0;
  return async (req:IncomingMessage, res:ServerResponse, next:()=>void) => {
    if(req.url!=="/api/social/status" && req.url!=="/api/social/run") return next();
    const respond=(status:number,body:unknown)=>{
      if(res.destroyed || res.writableEnded)return;
      res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Connection":"close"});
      res.end(JSON.stringify(body));
    };
    const port=req.socket.localPort;
    const host=req.headers.host;
    const validHost=host==="127.0.0.1:"+port||host==="localhost:"+port;
    const local=req.socket.remoteAddress==="127.0.0.1"||req.socket.remoteAddress==="::ffff:127.0.0.1";
    const sameOrigin=req.headers.origin==="http://"+host;
    if(!local||!validHost||(req.headers.origin!==undefined&&!sameOrigin)||
      (req.headers["sec-fetch-site"]!==undefined&&req.headers["sec-fetch-site"]!=="same-origin"&&req.headers["sec-fetch-site"]!=="none")){
      respond(403,socialError("UNSUPPORTED","Local same-origin access only."));return;
    }
    if(req.url==="/api/social/status"){
      if(req.method!=="GET"){respond(405,socialError("UNSUPPORTED","GET required."));return;}
      respond(200,{local:true,keyConfigured:Boolean(process.env.MONID_API_KEY?.trim()),usage:socialClient.usage()});return;
    }
    if(req.method!=="POST"||!sameOrigin||req.headers["x-aitoolbox-social"]!=="1"){
      respond(403,socialError("UNSUPPORTED","A same-origin Social run is required."));return;
    }
    if(!/^application\/json(?:\s*;.*)?$/i.test(req.headers["content-type"]??"")||
       (req.headers["content-encoding"]&&req.headers["content-encoding"]!=="identity")){
      respond(415,socialError("INVALID_INPUT","Uncompressed JSON is required."));return;
    }
    if(Number(req.headers["content-length"])>MAX_BODY){respond(413,socialError("LIMIT","Request exceeds size limit."));return;}
    if(active>=MAX_CONCURRENT){respond(429,socialError("BUSY","Local Social runner is busy."));return;}
    active++;
    let received=0;
    const chunks:Buffer[]=[];
    let timer:ReturnType<typeof setTimeout>|undefined;
    try {
      const body=await new Promise<unknown>((resolve,reject)=>{
        const cleanup=()=>{clearTimeout(timer);req.off("data",onData);req.off("end",onEnd);req.off("error",onError);req.off("aborted",onError);};
        const onError=()=>{cleanup();reject(new Error("Incomplete input"));};
        const onData=(chunk:Buffer)=>{
          received+=chunk.length;
          if(received>MAX_BODY){req.pause();onError();return;}
          chunks.push(chunk);
        };
        const onEnd=()=>{
          cleanup();
          try{resolve(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks))));}catch{reject(new Error("Invalid JSON"));}
        };
        timer=setTimeout(()=>{req.pause();onError();},5000);
        req.on("data",onData);req.on("end",onEnd);req.on("error",onError);req.on("aborted",onError);
      });
      if(!isObject(body)||typeof body.tool!=="string"){respond(400,socialError("INVALID_INPUT","A tool and arguments are required."));return;}
      if(res.destroyed)return;
      const {tool,...args}=body;
      const result=await callSocialTool(tool,args);
      respond(200,{result,usage:socialClient.usage()});
    } catch {
      respond(400,socialError("INVALID_INPUT","Invalid, oversized or incomplete Social request."));
    } finally {clearTimeout(timer);active--;}
  };
}
