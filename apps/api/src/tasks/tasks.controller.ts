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
import { TasksService } from './tasks.service';
import {
  AddCommentDto,
  AddSubtaskDto,
  CreateTaskDto,
  UpdateSubtaskDto,
  UpdateTaskDto,
} from './dto/task.dto';
import { Roles } from '@/auth/roles.decorator';
import { CurrentUser } from '@/auth/current-user.decorator';
import type { JwtPayload } from '@/auth/auth.types';

@Controller()
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get('projects/:projectId/tasks')
  list(@Param('projectId') projectId: string) {
    return this.tasks.listForProject(projectId);
  }

  @Roles('admin', 'member')
  @Post('projects/:projectId/tasks')
  create(@Param('projectId') projectId: string, @Body() dto: CreateTaskDto) {
    return this.tasks.create(projectId, dto);
  }

  @Roles('admin', 'member')
  @Patch('tasks/:id')
  update(@Param('id') id: string, @Body() dto: UpdateTaskDto) {
    return this.tasks.update(id, dto);
  }

  @Roles('admin', 'member')
  @Delete('tasks/:id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.tasks.remove(id);
  }

  @Roles('admin', 'member')
  @Post('tasks/:id/subtasks')
  addSubtask(@Param('id') id: string, @Body() dto: AddSubtaskDto) {
    return this.tasks.addSubtask(id, dto);
  }

  @Roles('admin', 'member')
  @Patch('subtasks/:id')
  updateSubtask(@Param('id') id: string, @Body() dto: UpdateSubtaskDto) {
    return this.tasks.updateSubtask(id, dto);
  }

  @Roles('admin', 'member')
  @Delete('subtasks/:id')
  removeSubtask(@Param('id') id: string) {
    return this.tasks.removeSubtask(id);
  }

  @Roles('admin', 'member')
  @Post('tasks/:id/comments')
  addComment(
    @Param('id') id: string,
    @Body() dto: AddCommentDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.tasks.addComment(id, user.sub, dto);
  }
}
