import { Body, Controller, Param, Post } from '@nestjs/common';
import { GenerationService } from './generation.service';
import { GenerateDto } from './dto/generate.dto';
import { Roles } from '@/auth/roles.decorator';

@Controller('projects/:projectId/generate')
export class GenerationController {
  constructor(private readonly generation: GenerationService) {}

  @Roles('admin', 'member')
  @Post()
  generate(@Param('projectId') projectId: string, @Body() dto: GenerateDto) {
    return this.generation.generate(projectId, dto);
  }
}
