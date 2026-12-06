import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CanvasService } from './canvas.service';
import { CreateCanvasDto, UpdateCanvasDto, CopyCanvasDto } from './dto/canvas.dto';
import { Roles } from '@/auth/roles.decorator';

@Controller()
export class CanvasController {
  constructor(private readonly canvas: CanvasService) {}

  @Get('projects/:projectId/canvases')
  list(@Param('projectId') projectId: string) {
    return this.canvas.listForProject(projectId);
  }

  @Roles('admin', 'member')
  @Post('projects/:projectId/canvases')
  create(@Param('projectId') projectId: string, @Body() dto: CreateCanvasDto) {
    return this.canvas.create(projectId, dto);
  }

  @Get('canvases/:id')
  get(@Param('id') id: string) {
    return this.canvas.get(id);
  }

  @Roles('admin', 'member')
  @Patch('canvases/:id')
  update(@Param('id') id: string, @Body() dto: UpdateCanvasDto) {
    return this.canvas.update(id, dto);
  }

  @Roles('admin', 'member')
  @Delete('canvases/:id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.canvas.remove(id);
  }

  @Roles('admin', 'member')
  @Post('canvases/:id/copy')
  copy(@Param('id') id: string, @Body() dto: CopyCanvasDto) {
    return this.canvas.copyToProject(id, dto.toProjectId, dto.name);
  }
}
