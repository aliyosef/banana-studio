import {
  All,
  Controller,
  Req,
  Res,
  UnauthorizedException,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { McpService } from './mcp.service';
import { Public } from '@/auth/public.decorator';

@Controller({ path: 'mcp', version: VERSION_NEUTRAL })
export class McpController {
  constructor(private readonly mcp: McpService) {}

  // Stateless Streamable-HTTP: a fresh server + transport per request.
  @Public()
  @All()
  async handle(@Req() req: Request, @Res() res: Response): Promise<void> {
    const auth = req.headers.authorization;
    const token = auth?.startsWith('Bearer ') ? auth.slice(7) : undefined;
    if (!(await this.mcp.validateToken(token))) {
      throw new UnauthorizedException('Invalid MCP token');
    }

    const server = this.mcp.createServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => {
      void transport.close();
      void server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      // Ensure per-request server/transport are torn down even if the response
      // 'close' event never fires (connect/handleRequest threw early).
      void transport.close();
      void server.close();
      throw err;
    }
  }
}
