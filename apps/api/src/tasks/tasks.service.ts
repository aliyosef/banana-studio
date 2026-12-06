import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import type {
  AddCommentDto,
  AddSubtaskDto,
  CreateTaskDto,
  UpdateSubtaskDto,
  UpdateTaskDto,
} from './dto/task.dto';

const taskInclude = {
  subtasks: { orderBy: { order: 'asc' } },
  comments: {
    orderBy: { createdAt: 'asc' },
    include: { author: { select: { id: true, name: true, hue: true } } },
  },
} satisfies Prisma.TaskInclude;

type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

function serialize(t: TaskWithRelations) {
  return {
    id: t.id,
    projectId: t.projectId,
    title: t.title,
    description: t.description,
    status: t.status,
    assigneeId: t.assigneeId,
    subtasks: t.subtasks.map((s) => ({ id: s.id, title: s.title, done: s.done })),
    comments: t.comments.map((c) => ({
      id: c.id,
      authorId: c.authorId,
      author: c.author,
      body: c.body,
      at: c.createdAt,
    })),
    createdAt: t.createdAt,
  };
}

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async listForProject(projectId: string) {
    await this.assertProject(projectId);
    const tasks = await this.prisma.task.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      include: taskInclude,
    });
    return tasks.map(serialize);
  }

  async create(projectId: string, dto: CreateTaskDto) {
    await this.assertProject(projectId);
    const task = await this.prisma.task.create({
      data: { projectId, title: dto.title, status: dto.status ?? 'todo' },
      include: taskInclude,
    });
    return serialize(task);
  }

  async update(id: string, dto: UpdateTaskDto) {
    await this.findOrThrow(id);
    const task = await this.prisma.task.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        assigneeId: dto.assigneeId === undefined ? undefined : dto.assigneeId,
      },
      include: taskInclude,
    });
    return serialize(task);
  }

  async remove(id: string): Promise<void> {
    await this.findOrThrow(id);
    await this.prisma.task.delete({ where: { id } });
  }

  async addSubtask(taskId: string, dto: AddSubtaskDto) {
    await this.findOrThrow(taskId);
    const count = await this.prisma.subTask.count({ where: { taskId } });
    await this.prisma.subTask.create({ data: { taskId, title: dto.title, order: count } });
    return this.getOne(taskId);
  }

  async updateSubtask(id: string, dto: UpdateSubtaskDto) {
    const sub = await this.prisma.subTask.findUnique({ where: { id } });
    if (!sub) throw new NotFoundException('Subtask not found');
    await this.prisma.subTask.update({ where: { id }, data: { title: dto.title, done: dto.done } });
    return this.getOne(sub.taskId);
  }

  async removeSubtask(id: string) {
    const sub = await this.prisma.subTask.findUnique({ where: { id } });
    if (!sub) throw new NotFoundException('Subtask not found');
    await this.prisma.subTask.delete({ where: { id } });
    return this.getOne(sub.taskId);
  }

  async addComment(taskId: string, authorId: string, dto: AddCommentDto) {
    await this.findOrThrow(taskId);
    await this.prisma.taskComment.create({ data: { taskId, authorId, body: dto.body } });
    return this.getOne(taskId);
  }

  private async getOne(id: string) {
    const task = await this.prisma.task.findUnique({ where: { id }, include: taskInclude });
    if (!task) throw new NotFoundException('Task not found');
    return serialize(task);
  }

  private async findOrThrow(id: string): Promise<{ id: string }> {
    const task = await this.prisma.task.findUnique({ where: { id }, select: { id: true } });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  private async assertProject(projectId: string): Promise<void> {
    const exists = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException('Project not found');
  }
}
