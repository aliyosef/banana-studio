import { Module } from '@nestjs/common';
import { ProjectsModule } from '@/projects/projects.module';
import { IdentityModule } from '@/identity/identity.module';
import { GenerationModule } from '@/generation/generation.module';
import { ImagesModule } from '@/images/images.module';
import { CanvasModule } from '@/canvas/canvas.module';
import { TasksModule } from '@/tasks/tasks.module';
import { PlanModule } from '@/plan/plan.module';
import { McpService } from './mcp.service';
import { McpController } from './mcp.controller';
import { McpConnectorController } from './mcp-connector.controller';

@Module({
  imports: [ProjectsModule, IdentityModule, GenerationModule, ImagesModule, CanvasModule, TasksModule, PlanModule],
  providers: [McpService],
  controllers: [McpController, McpConnectorController],
})
export class McpModule {}
