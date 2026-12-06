import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { createReadStream, existsSync } from 'node:fs';
import type { Response } from 'express';
import { IdentityService } from './identity.service';
import { CreateAssetDto } from './dto/identity.dto';
import { Roles } from '@/auth/roles.decorator';

@Controller('projects/:projectId/identity')
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}

  @Get()
  full(@Param('projectId') projectId: string) {
    return this.identity.getFullIdentity(projectId);
  }

  @Get('documents')
  listDocuments(@Param('projectId') projectId: string) {
    return this.identity.listDocuments(projectId);
  }

  @Roles('admin', 'member')
  @Post('documents')
  @UseInterceptors(FileInterceptor('file'))
  upload(@Param('projectId') projectId: string, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new NotFoundException('No file uploaded');
    return this.identity.addDocument(projectId, file);
  }

  @Get('documents/:id/download')
  async download(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { path, name } = await this.identity.getDocumentFile(projectId, id);
    if (!existsSync(path)) throw new NotFoundException('File missing from storage');
    res.set({
      'Content-Disposition': `attachment; filename="${encodeURIComponent(name)}"`,
    });
    return new StreamableFile(createReadStream(path));
  }

  @Roles('admin', 'member')
  @Delete('documents/:id')
  @HttpCode(204)
  removeDocument(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.identity.removeDocument(projectId, id);
  }

  @Roles('admin', 'member')
  @Post('assets')
  addAsset(@Param('projectId') projectId: string, @Body() dto: CreateAssetDto) {
    return this.identity.addAsset(projectId, dto);
  }

  @Roles('admin', 'member')
  @Delete('assets/:id')
  @HttpCode(204)
  removeAsset(@Param('projectId') projectId: string, @Param('id') id: string): Promise<void> {
    return this.identity.removeAsset(projectId, id);
  }
}
