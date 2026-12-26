import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema, ListToolsRequestSchema, ListResourcesRequestSchema,
  ListResourceTemplatesRequestSchema, ReadResourceRequestSchema, ListPromptsRequestSchema,
  GetPromptRequestSchema, McpError, ErrorCode,
} from "@modelcontextprotocol/sdk/types.js";
import { agentCapabilities } from "../src/data/agent-capabilities.ts";
import { catalogResources, readCatalog } from "./catalog.ts";
import { callOperation } from "./operations.ts";
import { getPrompt, promptCatalog } from "./prompts.ts";
import { MAX_TOOL_RESULT_BYTES, sizeInBytes } from "./validation.ts";
import { callSocialTool, socialToolDefinitions, socialToolNames } from "./social.ts";

const info = { name:"aitoolbox", title:"AIToolbox", version:"0.2.0" };
const RESOURCE_PAGE_SIZE = 40;

export function createMcpServer() {
  // The low-level official SDK server permits one canonical JSON Schema
  // manifest to be shared directly with the browser without a second registry.
  const server = new Server(info, {
    capabilities:{ tools:{listChanged:false}, resources:{subscribe:false,listChanged:false}, prompts:{listChanged:false} },
    instructions:"AIToolbox is a local toolbox. Deterministic operations run locally with no network. The four social data tools are the explicit exception: they call Monid Free Social API with the user's own MONID_API_KEY (50/hr, 200/day free) and return structured RATE_LIMITED errors. External links and commands are metadata only; never execute them automatically.",
  });
  // Suppress SDK errors containing raw protocol payloads. No user input is
  // logged, including malformed requests and JSON parser failures.
  server.onerror = () => {};
  server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools:[
      ...agentCapabilities.map(({name,title,description,inputSchema}) => ({
        name,title,description,inputSchema:{ ...inputSchema, required:[...inputSchema.required] },
        annotations:{ title,readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false },
      })),
      ...socialToolDefinitions.map(({name,title,description,inputSchema}) => ({
        name,title,description,inputSchema,
        annotations:{ title,readOnlyHint:true,destructiveHint:false,idempotentHint:false,openWorldHint:true },
      })),
    ],
  }));
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (socialToolNames.has(request.params.name)) {
      let social = await callSocialTool(request.params.name, request.params.arguments ?? {});
      let text = JSON.stringify(social);
      if (2 * sizeInBytes(text) > MAX_TOOL_RESULT_BYTES) {
        social = {ok:false,error:{code:"LIMIT",message:"Social result exceeds MCP output limit."}};
        text = JSON.stringify(social);
      }
      return { content:[{type:"text",text}], structuredContent:social as unknown as Record<string,unknown>, isError:!social.ok };
    }
    const response = callOperation(request.params.name,request.params.arguments ?? {});
    const formatted = JSON.stringify(response);
    return { content:[{type:"text",text:formatted}], structuredContent:response, isError:!response.ok };
  });
  server.setRequestHandler(ListResourcesRequestSchema, (request) => {
    const cursor = request.params?.cursor;
    if (cursor !== undefined && !/^page:[0-9]{1,4}$/.test(cursor)) throw new McpError(ErrorCode.InvalidParams,"Invalid catalog cursor.");
    const offset = cursor ? Number(cursor.slice(5)) : 0;
    if (offset >= catalogResources.length || offset % RESOURCE_PAGE_SIZE !== 0) throw new McpError(ErrorCode.InvalidParams,"Invalid catalog cursor.");
    const end = offset + RESOURCE_PAGE_SIZE;
    return { resources:catalogResources.slice(offset,end), ...(end < catalogResources.length ? {nextCursor:`page:${end}`} : {}) };
  });
  server.setRequestHandler(ListResourceTemplatesRequestSchema, () => ({resourceTemplates:[]}));
  server.setRequestHandler(ReadResourceRequestSchema, (request) => {
    const uri = request.params.uri;
    const data = readCatalog(uri);
    if (data === undefined) throw new McpError(ErrorCode.InvalidParams,"Unknown AIToolbox catalog URI.");
    const text = JSON.stringify(data);
    if (sizeInBytes(text) > MAX_TOOL_RESULT_BYTES) throw new McpError(ErrorCode.InvalidRequest,"Resource exceeds output limit. Use search_catalog and individual resources.");
    return {contents:[{uri,mimeType:"application/json",text}]};
  });
  server.setRequestHandler(ListPromptsRequestSchema, () => ({prompts:promptCatalog}));
  server.setRequestHandler(GetPromptRequestSchema, (request) => {
    const prompt = getPrompt(request.params.name,request.params.arguments);
    if (!prompt) throw new McpError(ErrorCode.InvalidParams,"Unknown prompt or invalid arguments.");
    return prompt;
  });
  return server;
}
