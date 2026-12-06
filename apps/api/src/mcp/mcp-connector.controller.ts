import { Controller, Get, Post } from '@nestjs/common';
import { McpService } from './mcp.service';
import { Roles } from '@/auth/roles.decorator';

@Controller('mcp-connector')
export class McpConnectorController {
  constructor(private readonly mcp: McpService) {}

  // Returns the live bearer token, which grants full MCP access — generation
  // on the operator's key, deletes, and outbound email. Admins only.
  @Roles('admin')
  @Get()
  info() {
    return this.mcp.getConnectorInfo();
  }

  @Roles('admin')
  @Post('regenerate')
  regenerate() {
    return this.mcp.regenerateToken();
  }
}
