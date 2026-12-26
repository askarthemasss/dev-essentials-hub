import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { request } from "node:http";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { agentCapabilities } from "../src/data/agent-capabilities.ts";
import { catalogResources } from "./catalog.ts";
import { createMcpHttpServer } from "./http.ts";
import { SOCIAL_EXECUTION_BUDGET_MS } from "../src/lib/social.ts";

const makeClient = () => new Client({name:"aitoolbox-integration",version:"1.0.0"});
async function verifyClient(client: Client) {
  assert.equal(client.getServerVersion()?.name,"aitoolbox");
  const listed = await client.listTools();
  assert.deepEqual(new Set(listed.tools.map((tool) => tool.name)),new Set([...agentCapabilities.map((tool) => tool.name),"social_search","social_comments","social_transcript","creator_profile"]));
  assert.ok(listed.tools.every((tool) => tool.annotations?.readOnlyHint));
  assert.ok(listed.tools.filter((tool) => !tool.name.startsWith("social_") && tool.name !== "creator_profile").every((tool) => tool.annotations?.openWorldHint === false));
  const result = await client.callTool({name:"json_format",arguments:{text:'{"value":1}',indent:0}});
  assert.deepEqual(result.structuredContent,{ok:true,data:{text:'{"value":1}'}});
  assert.ok(!result.isError);
  const rejected = await client.callTool({name:"json_format",arguments:{text:"INVALID-TEST-FIXTURE-DATA"}});
  assert.equal(rejected.isError,true);
  assert.ok(!JSON.stringify(rejected).includes("INVALID-TEST-FIXTURE-DATA"));
  let cursor: string | undefined;
  const allUris = new Set<string>();
  do {
    const page = await client.listResources(cursor ? {cursor} : undefined);
    for (const resource of page.resources) { assert.ok(!allUris.has(resource.uri)); allUris.add(resource.uri); }
    cursor = page.nextCursor;
  } while (cursor);
  assert.deepEqual(allUris,new Set(catalogResources.map((resource) => resource.uri)));
  for (const uri of ["aitoolbox://catalog/tools/json-formatter","aitoolbox://catalog/resources","aitoolbox://catalog/skills","aitoolbox://catalog/security"]) {
    const resource = await client.readResource({uri});
    assert.equal(resource.contents[0].uri,uri);
    assert.equal(resource.contents[0].mimeType,"application/json");
    assert.ok("text" in resource.contents[0] && JSON.parse(resource.contents[0].text));
  }
  await assert.rejects(client.readResource({uri:"file:///etc/passwd"}));
  const prompts = await client.listPrompts();
  assert.ok(prompts.prompts.some((prompt) => prompt.name === "plan_task"));
  const plan = await client.getPrompt({name:"plan_task",arguments:{goal:"verify a build"}});
  assert.equal(plan.messages[0].role,"user");
  assert.ok("text" in plan.messages[0].content && plan.messages[0].content.text.includes("verify a build"));
}

test("real SDK client initializes and uses tools, resources and prompts over stdio", async () => {
  const transport = new StdioClientTransport({
    command:process.execPath,
    args:["--experimental-strip-types",fileURLToPath(new URL("./stdio.ts",import.meta.url))],
    stderr:"pipe",
  });
  const client = makeClient();
  try {
    await client.connect(transport);
    await verifyClient(client);
  } finally {
    await client.close();
  }
});

async function raw(url: URL, options: {method?:string;headers?:Record<string,string>;body?:string}) {
  return new Promise<{status:number;headers:Record<string,unknown>;body:string}>((resolve,reject) => {
    const req = request(url,{method:options.method ?? "POST",headers:options.headers},(res) => {
      const chunks:Buffer[] = [];
      res.on("data",(chunk:Buffer) => chunks.push(chunk));
      res.on("end",() => resolve({status:res.statusCode!,headers:res.headers,body:Buffer.concat(chunks).toString()}));
    });
    req.on("error",reject);
    req.end(options.body);
  });
}

test("real SDK client initializes and uses tools, resources and prompts over loopback Streamable HTTP", async () => {
  const server = createMcpHttpServer();
  const client = makeClient();
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    assert.equal(address.address,"127.0.0.1");
    const url = new URL(`http://127.0.0.1:${address.port}/mcp`);
    const transport = new StreamableHTTPClientTransport(url);
    await client.connect(transport);
    await verifyClient(client);

    const headers = {"Content-Type":"application/json","Accept":"application/json,text/event-stream"};
    assert.equal((await raw(url,{method:"GET"})).status,405);
    const origin = await raw(url,{headers:{...headers,Origin:"https://untrusted.example"},body:"{}"});
    assert.equal(origin.status,403);
    assert.equal(origin.headers["access-control-allow-origin"],undefined);
    assert.equal((await raw(url,{headers:{...headers,Host:"untrusted.example"},body:"{}"})).status,403);
    assert.equal((await raw(url,{headers:{"Content-Type":"text/plain"},body:"hello"})).status,415);
    assert.equal((await raw(url,{headers,body:"{broken"})).status,400);
    assert.equal((await raw(url,{headers,body:JSON.stringify(["x"])})).status,400);
    assert.equal((await raw(url,{headers,body:"x".repeat(257*1024)})).status,413);
    assert.equal((await raw(new URL("/etc/passwd",url),{headers,body:"{}"})).status,404);
  } finally {
    await client.close();
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

 test("local HTTP timeout permits the complete bounded Social execution budget", () => {
  const server=createMcpHttpServer();
  assert.ok(server.timeout > SOCIAL_EXECUTION_BUDGET_MS);
});
