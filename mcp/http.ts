import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { pathToFileURL } from "node:url";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from "./server.ts";
import { SOCIAL_EXECUTION_BUDGET_MS } from "../src/lib/social.ts";

const HOST = "127.0.0.1";
const DEFAULT_PORT = 8765;
const MAX_BODY = 256 * 1024;
const MAX_CONCURRENT = 8;

function respond(response: ServerResponse, code: number, message: string) {
  if (response.headersSent) { response.end(); return; }
  response.writeHead(code,{
    "Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Connection":"close",
    "X-Content-Type-Options":"nosniff",
    ...(code === 405 ? {Allow:"POST"} : {}),
  });
  response.end(JSON.stringify({jsonrpc:"2.0",id:null,error:{code:-32000,message}}));
}
class RequestFailure extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

async function readBody(request: IncomingMessage): Promise<unknown> {
  const length = request.headers["content-length"];
  if (length && (!/^\d+$/.test(length) || Number(length) > MAX_BODY)) throw new RequestFailure(413,"MCP request exceeds size limit.");
  const data = await new Promise<Buffer>((resolve,reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    const detach = () => {
      request.off("data", onData);
      request.off("end", onEnd);
      request.off("aborted", onError);
      request.off("error", onError);
    };
    const onError = () => { detach(); reject(new RequestFailure(400,"Incomplete request.")); };
    const onEnd = () => { detach(); resolve(Buffer.concat(chunks,total)); };
    const onData = (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY) {
        // Stop consuming oversized bodies; connection is closed by response.
        request.pause();
        detach();
        reject(new RequestFailure(413,"MCP request exceeds size limit."));
      } else chunks.push(chunk);
    };
    request.on("data",onData);
    request.on("end",onEnd);
    request.on("aborted",onError);
    request.on("error",onError);
  });
  try {
    const parsed = JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(data)) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("shape");
    return parsed;
  } catch { throw new RequestFailure(400,"Expected one valid JSON-RPC object."); }
}

/** Local-only, stateless Streamable HTTP adapter. Not a public web service. */
export function createMcpHttpServer() {
  let active = 0;
  const server = createServer({ requestTimeout:10_000, headersTimeout:5000, keepAliveTimeout:1000, maxHeaderSize:8192 },
    async (request,response) => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : DEFAULT_PORT;
      const hosts = new Set([`${HOST}:${port}`,`localhost:${port}`]);
      const allowedOrigins = new Set([...hosts].map((host) => `http://${host}`));
      // Explicit Host + Origin checks mitigate DNS rebinding and cross-origin
      // local requests. No wildcard CORS, proxy or arbitrary address binding.
      if (!hosts.has(request.headers.host ?? "") || request.socket.remoteAddress !== HOST
        || (request.headers.origin !== undefined && !allowedOrigins.has(request.headers.origin))) {
        respond(response,403,"MCP endpoint accepts loopback host/origin only.");
        return;
      }
      if (request.url !== "/mcp") { respond(response,404,"Unknown endpoint."); return; }
      // Stateless JSON response mode does not offer a standalone SSE stream.
      if (request.method !== "POST") { respond(response,405,"POST required for stateless MCP."); return; }
      if (!/^application\/json(?:\s*;.*)?$/i.test(request.headers["content-type"] ?? "")
        || (request.headers["content-encoding"] && request.headers["content-encoding"] !== "identity")) {
        respond(response,415,"Uncompressed application/json required.");
        return;
      }
      if (active >= MAX_CONCURRENT) { respond(response,429,"MCP server is busy. Retry later."); return; }
      active++;
      let mcp: ReturnType<typeof createMcpServer> | undefined;
      let finished = false;
      const release = () => {
        if (finished) return;
        finished = true;
        active--;
        if (mcp) void mcp.close().catch(() => {});
      };
      response.once("close",release);
      try {
        const body = await readBody(request);
        if (response.destroyed || finished) return;
        mcp = createMcpServer();
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator:undefined, enableJsonResponse:true, maxRequestBodySize:MAX_BODY,
        });
        await mcp.connect(transport);
        response.setHeader("Cache-Control","no-store");
        // SDK owns JSON-RPC and Streamable HTTP framing/negotiation.
        await transport.handleRequest(request,response,body);
      } catch (error) {
        respond(response,error instanceof RequestFailure ? error.status : 500,
          error instanceof RequestFailure ? error.message : "MCP request failed.");
      } finally {
        if (response.writableEnded || response.destroyed) release();
      }
    },
  );
  server.maxConnections = 32;
  server.maxRequestsPerSocket = 100;
  // Allow the bounded local Social queue and provider request to return a structured result.
  server.setTimeout(SOCIAL_EXECUTION_BUDGET_MS + 15_000, (socket) => socket.destroy());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rawPort = process.env.AITOOLBOX_MCP_PORT ?? String(DEFAULT_PORT);
  const port = Number(rawPort);
  if (!/^\d{1,5}$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
    process.stderr.write("AIToolbox: invalid local MCP port.\n");
    process.exitCode = 1;
  } else {
    const server = createMcpHttpServer();
    server.on("error",() => { process.stderr.write("AIToolbox: unable to start local HTTP MCP server.\n"); process.exitCode=1; });
    server.listen(port,HOST,() => process.stderr.write(`AIToolbox local MCP: http://${HOST}:${port}/mcp\n`));
  }
}
