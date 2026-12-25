import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createMcpServer } from "./server.ts";

const server = createMcpServer();
const transport = new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize:256 * 1024 });

try {
  await server.connect(transport);
} catch {
  // stdout must remain strictly newline-delimited MCP JSON-RPC.
  process.stderr.write("AIToolbox: unable to start MCP stdio transport.\n");
  process.exitCode = 1;
}
