import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, request as httpRequest } from "node:http";
import { once } from "node:events";
import { createSocialMiddleware } from "./social-http.ts";

test("local browser handler rejects cross-origin, invalid input and exposes no key",async()=>{
  const middleware=createSocialMiddleware();
  const previous=process.env.MONID_API_KEY;
  delete process.env.MONID_API_KEY;
  const server=createServer((req,res)=>void middleware(req,res,()=>{res.writeHead(404).end();}));
  server.listen(0,"127.0.0.1");await once(server,"listening");
  const addr=server.address();assert.ok(addr&&typeof addr!=="string");
  const base="http://127.0.0.1:"+addr.port;
  const headers={"content-type":"application/json","x-aitoolbox-social":"1",origin:base};
  const request={tool:"social_search",platform:"reddit",query:"fixture"};
  const post=(body:unknown,overrides:Record<string,string>={})=>fetch(base+"/api/social/run",{method:"POST",headers:{...headers,...overrides},body:JSON.stringify(body)});
  try{
    const status=await fetch(base+"/api/social/status");
    assert.equal(status.status,200);
    assert.equal(status.headers.get("cache-control"),"no-store");
    assert.equal((await status.json()).keyConfigured,false);
    assert.equal((await post(request,{origin:"https://example.test"})).status,403);
    const badHost=await new Promise<number>((resolve,reject)=>{
      const req=httpRequest(base+"/api/social/run",{method:"POST",headers:{...headers,host:"example.test"}},res=>{res.resume();resolve(res.statusCode??0);});
      req.on("error",reject);req.end(JSON.stringify(request));
    });
    assert.equal(badHost,403);
    assert.equal((await post(request,{"x-aitoolbox-social":"0"})).status,403);
    assert.equal((await post(request,{"content-type":"text/plain"})).status,415);
    assert.equal((await post({...request,query:"x".repeat(9000)})).status,413);
    const invalid=await post({...request,limit:100});
    assert.equal((await invalid.json()).result.error.code,"INVALID_INPUT");
    const noKey=await post(request);
    assert.equal((await noKey.json()).result.error.code,"NO_API_KEY");
    assert.equal((await fetch(base+"/api/social/unknown")).status,404);
  }finally{
    if(previous===undefined)delete process.env.MONID_API_KEY;else process.env.MONID_API_KEY=previous;
    server.close();await once(server,"close");
  }
});
