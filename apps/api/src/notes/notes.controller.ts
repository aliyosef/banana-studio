import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { NotesService } from './notes.service';
import { Roles } from '@/auth/roles.decorator';
import { CurrentUser } from '@/auth/current-user.decorator';
import type { JwtPayload } from '@/auth/auth.types';

class CreateNoteDto {
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  body!: string;
}

@Controller()
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Get('projects/:projectId/notes')
  list(@Param('projectId') projectId: string) {
    return this.notes.listForProject(projectId);
  }

  @Roles('admin', 'member')
  @Post('projects/:projectId/notes')
  create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateNoteDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.notes.create(projectId, user.sub, dto.body);
  }

  @Roles('admin', 'member')
  @Delete('notes/:id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.notes.remove(id);
  }
}
