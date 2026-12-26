import test from "node:test";
import assert from "node:assert/strict";
import { agentCapabilities, MAX_TOOL_TEXT_LENGTH } from "../src/data/agent-capabilities.ts";
import { socialToolDefinitions } from "../src/data/social-capabilities.ts";
import { tools } from "../src/data/tools.ts";
import { resources } from "../src/data/resources.ts";
import { skills } from "../src/data/skills.ts";
import { securityTools } from "../src/data/security.ts";
import { catalogResources, catalogSummaries, readCatalog, searchCatalog } from "./catalog.ts";
import { callOperation } from "./operations.ts";

function success(name: string, args: unknown): unknown {
  const result = callOperation(name,args);
  assert.equal(result.ok,true,JSON.stringify(result));
  return result.data;
}

test("every advertised operation has a working example, unique name, and schema", () => {
  assert.equal(new Set(agentCapabilities.map((item) => item.name)).size,agentCapabilities.length);
  for (const item of agentCapabilities) {
    assert.doesNotThrow(() => success(item.name,item.example),item.name);
    assert.equal(item.inputSchema.additionalProperties,false);
    for (const id of [item.toolId,...item.relatedToolIds ?? []].filter(Boolean)) {
      assert.ok(tools.some((tool) => tool.id === id),`${item.name} mapped to missing browser tool ${id}`);
    }
  }
});
test("all built-in and curated catalog entries are accessible with exact local URIs", () => {
  assert.equal(new Set(catalogResources.map((item) => item.uri)).size,catalogResources.length);
  for (const [kind, count] of [
    ["tools",tools.length],["agent-tools",agentCapabilities.length + socialToolDefinitions.length],["resources",resources.length],
    ["skills",skills.length],["security",securityTools.length + 1],
  ]) assert.equal(catalogSummaries.filter((item) => item.kind === kind).length,count);
  for (const resource of catalogResources) assert.notEqual(readCatalog(resource.uri),undefined,resource.uri);
  assert.equal(readCatalog("file:///etc/passwd"),undefined);
  assert.equal(readCatalog("https://example.com"),undefined);
  assert.equal(readCatalog("aitoolbox://catalog/tools/../../secrets"),undefined);
  assert.ok(catalogSummaries.some((item) => item.access === "browser-only"));
  assert.ok(catalogSummaries.filter((item) => ["resources","skills","security"].includes(item.kind)).every((item) => item.access === "reference-only"));
  const results = searchCatalog("json","tools",2);
  assert.equal(results.entries.length,2);
  assert.equal(results.nextOffset,2);
  assert.notDeepEqual(searchCatalog("json","tools",2,2).entries,results.entries);
});
test("reject unknown names, argument shape and oversized, deep, non-finite inputs", () => {
  for (const result of [
    callOperation("constructor",{}),
    callOperation("json_format",{text:"{}",evil:true}),
    callOperation("json_format",{text:8}),
    callOperation("json_format",{text:"x".repeat(MAX_TOOL_TEXT_LENGTH + 1)}),
    callOperation("json_format",{text:"[".repeat(33)+"0"+"]".repeat(33)}),
    callOperation("json_format",{text:"1e999"}),
    callOperation("hash_text",{text:"",algorithm:"md5"}),
  ]) assert.equal(result.ok,false);
  assert.deepEqual(success("json_validate",{text:"{"}),{valid:false,error:"Invalid JSON syntax or unsupported numeric precision/range."});
  const sensitive = "SECRET-FIXTURE-MUST-NOT-APPEAR";
  assert.ok(!JSON.stringify(callOperation("json_format",{text:sensitive})).includes(sensitive));
});
test("stable formatting, own-only paths, structural comparison and inference", () => {
  assert.deepEqual(success("json_format",{text:'{"a":1}',indent:0}),{text:'{"a":1}'});
  assert.deepEqual(success("json_path",{text:'{"a":{"b":[0]}}',path:"$.a.b[0]"}),{found:true,value:0});
  assert.deepEqual(success("json_path",{text:'{}',path:"$.constructor"}),{found:false});
  const structural = success("json_structural_diff",{before:'{"b":2,"a":1}',after:'{"a":1,"b":2}'}) as {equal:boolean};
  assert.equal(structural.equal,true);
  const changed = success("json_structural_diff",{before:'{"a/b":1}',after:'{"a/b":2}'}) as {changes:unknown[]};
  assert.deepEqual(changed.changes,[{path:"/a~1b",type:"changed",before:1,after:2}]);
  const inferred = success("schema_infer",{text:'{"x":[[1],"s"],"y":true}'}) as {schema:unknown};
  assert.equal((success("schema_validate",{text:'{"x":[[1],"s"],"y":true}',schema:JSON.stringify(inferred.schema)}) as {valid:boolean}).valid,true);
});
test("bounded safe schema subset rejects dynamic or external features", () => {
  const schema = '{"type":"object","properties":{"n":{"type":"integer","minimum":1},"s":{"type":"string","maxLength":2}},"required":["n"],"additionalProperties":false}';
  const result = success("schema_validate",{text:'{"n":0,"s":"long","unknown":true}',schema}) as {valid:boolean;errors:unknown[]};
  assert.equal(result.valid,false);
  assert.deepEqual(result.errors,[{path:"/n",rule:"minimum"},{path:"/s",rule:"maxLength"},{path:"/unknown",rule:"additionalProperties"}]);
  for (const schema of ['{"$ref":"https://example.invalid/private"}','{"pattern":"(a+)+$"}','{"properties":{"x":{"not":{}}}}','{"minimum":10,"maximum":5}']) {
    const result = callOperation("schema_validate",{text:"{}",schema});
    assert.equal(result.ok,false);
    if (!result.ok) assert.equal(result.error.code,"UNSUPPORTED_SCHEMA");
  }
});
test("safe data conversion safeguards", () => {
  assert.deepEqual((success("csv_to_json",{text:"x,y\n1,2"}) as {rows:unknown[]}).rows,[{x:"1",y:"2"}]);
  assert.equal(callOperation("csv_to_json",{text:"x,x\n1,2"}).ok,false);
  assert.equal(callOperation("csv_to_json",{text:"x,y\n1"}).ok,false);
  const csv = success("json_to_csv",{text:'[{"a":"=1+2"},{"b":2}]'}) as {columns:string[];text:string};
  assert.deepEqual(csv.columns,["a","b"]);
  assert.ok(csv.text.includes("'=1+2"));
  for (const yaml of ["a: 1\na: 2","a: &x 1\nb: *x","3: value","x: !custom content","x: .inf"]) assert.equal(callOperation("yaml_to_json",{text:yaml}).ok,false,yaml);
  assert.deepEqual((success("yaml_to_json",{text:"a: 1\nb: true"}) as {data:unknown}).data,{a:1,b:true});
});
test("encoding round-trips and rejects non-UTF8, hashing and URI handling", () => {
  const encoded = success("base64_encode",{text:"café 🌍"}) as {text:string};
  assert.deepEqual(success("base64_decode",{text:encoded.text}),{text:"café 🌍"});
  assert.equal(callOperation("base64_decode",{text:"/w=="}).ok,false);
  assert.equal(callOperation("base64_decode",{text:"Zh=="}).ok,false);
  assert.equal(callOperation("hex_decode",{text:"ff"}).ok,false);
  assert.equal((success("hash_text",{text:"hello",algorithm:"sha256"}) as {digest:string}).digest,"2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");
});
test("agent context and secret findings are bounded and do not repeat secret values", () => {
  const raw = "hello\nAPI_KEY=fixture-not-real";
  const scanned = success("secret_scan",{text:raw});
  assert.ok(!JSON.stringify(scanned).includes("fixture-not-real"));
  assert.deepEqual((scanned as {findings:unknown[]}).findings,[{type:"credential_assignment",line:2}]);
  const redacted = success("secret_redact",{text:raw}) as {text:string;redacted:number};
  assert.equal(redacted.text,"hello\nAPI_KEY=[REDACTED]");
  assert.equal(redacted.redacted,1);
  assert.equal(callOperation("chunk_text",{text:"x",size:250,overlap:250}).ok,false);
  const text = "🌍".repeat(550);
  const chunks = (success("chunk_text",{text,size:250,overlap:50}) as {chunks:Array<{text:string;start:number;end:number}>}).chunks;
  assert.equal(chunks[1].start,200);assert.equal(chunks.at(-1)?.end,550);
  assert.equal(chunks.map((item,index) => index ? Array.from(item.text).slice(50).join("") : item.text).join(""),text);
  assert.equal((success("context_estimate",{text:"abcd",budget:5,reserved:4}) as {estimatedRemaining:number}).estimatedRemaining,0);
  assert.equal(callOperation("context_estimate",{text:"abc",budget:2,reserved:3}).ok,false);
});
test("URL and timestamp operations do not contact network or expose credential/query values", () => {
  const inspected = JSON.stringify(success("url_parse",{url:"https://test:password@example.invalid/a?q=private#secret"}));
  assert.ok(!["password","private","secret"].some((v) => inspected.includes(v)));
  assert.equal(callOperation("url_parse",{url:"file:///etc/passwd"}).ok,false);
  assert.equal(callOperation("timestamp_convert",{value:"2025-02-30T00:00:00Z",unit:"iso"}).ok,false);
  assert.equal(callOperation("timestamp_convert",{value:"2025-01-01T00:00:00",unit:"iso"}).ok,false);
  assert.equal((success("timestamp_convert",{value:"2024-02-29T00:00:00Z",unit:"iso"}) as {iso:string}).iso,"2024-02-29T00:00:00.000Z");
});

test("redaction handles quoted configuration keys, escaped quotes and complete long values", () => {
  const text = JSON.stringify({password: 'synthetic"value with tail',api_key:"x".repeat(1030),authorization:"Bearer fake-value"});
  const scan = success("secret_scan",{text}) as {count:number};
  assert.equal(scan.count,3);
  assert.ok(!JSON.stringify(scan).includes("synthetic"));
  const masked = success("secret_redact",{text}) as {text:string;redacted:number};
  assert.deepEqual(JSON.parse(masked.text),{password:"[REDACTED]",api_key:"[REDACTED]",authorization:"[REDACTED]"});
  assert.equal(masked.redacted,3);
  const unquoted = success("secret_redact",{text:"password="+"x".repeat(1030)}) as {text:string};
  assert.equal(unquoted.text,"password=[REDACTED]");
  const unfinished = success("secret_redact",{text:'password="synthetic unfinished'}) as {text:string};
  assert.equal(unfinished.text,'password="[REDACTED]');
  assert.equal((success("secret_scan",{text:"API_KEY=<placeholder>"}) as {count:number}).count,0);
});

test("rejects unsupported numeric precision before conversion, comparison or schema validation", () => {
  const text = '{"id":9007199254740993}';
  for (const name of ["json_format","json_to_yaml","schema_infer","json_to_typescript"]) {
    assert.equal(callOperation(name,{text}).ok,false,name);
  }
  assert.equal(callOperation("json_structural_diff",{before:'{"id":9007199254740992}',after:text}).ok,false);
  assert.equal(callOperation("schema_validate",{text:"9007199254740993",schema:'{"const":9007199254740992}'}).ok,false);
  assert.equal(callOperation("schema_validate",{text:"1",schema:'{"const":9007199254740993}'}).ok,false);
  assert.equal(callOperation("yaml_to_json",{text:"id: 9007199254740993"}).ok,false);
  assert.equal(callOperation("yaml_to_json",{text:"id: 0.123456789012345678"}).ok,false);
  assert.equal(callOperation("json_to_csv",{text:'['+text+']'}).ok,false);
  assert.deepEqual(success("yaml_to_json",{text:"a: .5\nb: 0x123"}),{data:{a:0.5,b:291},text:'{\n  "a": 0.5,\n  "b": 291\n}'});
  assert.equal((success("json_validate",{text}) as {valid:boolean}).valid,false);
});

test("UTF-8 MCP encoding and decoding preserve intentional leading BOM", () => {
  for (const [encode, decode] of [["base64_encode","base64_decode"],["hex_encode","hex_decode"]]) {
    const original = "\uFEFFhello😀";
    const {text} = success(encode,{text:original}) as {text:string};
    assert.deepEqual(success(decode,{text}),{text:original});
  }
});

test("IP and CIDR operations reject all scope suffixes rather than stripping them", () => {
  for (const value of ["fe80::1%","fe80::1%eth0","fe80::1%eth0%eth1"]) {
    assert.deepEqual(success("ip_parse",{value}),{valid:false});
    assert.equal(callOperation("cidr_inspect",{value:value+"/64"}).ok,false);
  }
  assert.equal((success("ip_parse",{value:"fe80::1"}) as {valid:boolean}).valid,true);
});

test("timestamps convert signed decimal seconds exactly to integer milliseconds", () => {
  for (const [value, milliseconds] of [["1.001",1001],["1.003",1003],["1.005",1005],["-1.001",-1001],["-0.001",-1],["8.001",8001],["8640000000000",8640000000000000]] as const) {
    const result = success("timestamp_convert",{value,unit:"seconds"}) as {milliseconds:number;iso:string};
    assert.equal(result.milliseconds,milliseconds);
    assert.equal(result.iso,new Date(milliseconds).toISOString());
  }
  for (const [value,unit] of [["1.0001","seconds"],["1.001","milliseconds"],["8640000000000.001","seconds"],["-8640000000000001","milliseconds"]]) {
    assert.equal(callOperation("timestamp_convert",{value,unit}).ok,false);
  }
  assert.equal((success("timestamp_convert",{value:"1001.000",unit:"milliseconds"}) as {milliseconds:number}).milliseconds,1001);
});

test("chunk count preflight accepts the exact 200-chunk boundary", () => {
  const args = {size:250,overlap:100};
  const exactly = success("chunk_text",{...args,text:"a".repeat(30100)}) as {chunks:Array<{start:number;end:number}>};
  assert.equal(exactly.chunks.length,200);
  assert.equal(exactly.chunks.at(-1)?.end,30100);
  assert.equal(callOperation("chunk_text",{...args,text:"a".repeat(30101)}).ok,false);
  assert.equal((success("chunk_text",{...args,text:""}) as {chunks:unknown[]}).chunks.length,0);
  assert.equal((success("chunk_text",{...args,text:"🌍".repeat(250)}) as {chunks:unknown[]}).chunks.length,1);
});

test("spreadsheet escaping does not change genuine numeric negative values", () => {
  const result = success("json_to_csv",{text:'[{"numeric":-42,"text":"-42","flag":true}]'}) as {text:string};
  assert.equal(result.text,'"numeric","text","flag"\r\n"-42","\'-42","true"');
});

test("spreadsheet escape covers multiline headers and text and whitespace-prefixed formulas", () => {
  const sample = JSON.stringify([{"=1+1\nrest":" \t=2+2\nrest",name:"\n@abc"}]);
  const result = success("json_to_csv",{text:sample}) as {text:string};
  assert.ok(result.text.includes("'=1+1\nrest"));
  assert.ok(result.text.includes("' \t=2+2\nrest"));
  assert.ok(result.text.includes("'\n@abc"));
});

test("spreadsheet-safe CSV rejects headers that would collide after escaping", () => {
  const text = JSON.stringify([{"=amount":1,"'=amount":2}]);
  assert.equal(callOperation("json_to_csv",{text}).ok,false);
});

test("JSON operations reject duplicate decoded object keys rather than collapsing data", () => {
  const text = '{"a":1,"\\u0061":2}';
  assert.deepEqual(success("json_validate",{text}),{valid:false,error:"Duplicate JSON object member name; use unique keys."});
  for (const [name,args] of [
    ["json_format",{text}],
    ["json_structural_diff",{before:text,after:'{"a":2}'}],
    ["schema_validate",{text,schema:'{}'}],
    ["json_to_yaml",{text}],
  ] as const) {
    const result = callOperation(name,args);
    assert.equal(result.ok,false);
    if (!result.ok) assert.match(result.error.message,/Duplicate JSON object member name/);
  }
  assert.equal((success("json_validate",{text:'[{"a":1},{"a":2}]'}) as {valid:boolean}).valid,true);
});
