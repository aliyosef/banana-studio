import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { ImagesService } from './images.service';
import { ShareDto } from './dto/share.dto';
import { UploadImageDto } from './dto/upload-image.dto';
import { Roles } from '@/auth/roles.decorator';
import { Public } from '@/auth/public.decorator';
import type { ModelId } from '@prisma/client';

@Controller()
export class ImagesController {
  constructor(private readonly images: ImagesService) {}

  @Get('projects/:projectId/images')
  listForProject(@Param('projectId') projectId: string) {
    return this.images.listForProject(projectId);
  }

  /** Upload an image (base64) → stored as a real GeneratedImage usable as a reference. */
  @Roles('admin', 'member')
  @Post('projects/:projectId/images/upload')
  upload(@Param('projectId') projectId: string, @Body() dto: UploadImageDto) {
    return this.images.createFromUpload(projectId, dto.base64, dto.ext, dto.prompt);
  }

  @Get('images')
  listAll(
    @Query('projectId') projectId?: string,
    @Query('model') model?: ModelId,
    @Query('shared') shared?: string,
  ) {
    return this.images.listAll({ projectId, model, sharedOnly: shared === 'true' });
  }

  @Roles('admin', 'member')
  @Delete('images/:id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.images.remove(id);
  }

  @Roles('admin', 'member')
  @Post('images/:id/share')
  share(@Param('id') id: string, @Body() dto: ShareDto) {
    return this.images.share(id, dto.expiresInDays);
  }

  @Roles('admin', 'member')
  @Delete('images/:id/share')
  @HttpCode(204)
  unshare(@Param('id') id: string): Promise<void> {
    return this.images.unshare(id);
  }
}

/** Public share resolver — no auth, version-neutral, at /api/s/:token. */
@Controller({ path: 's', version: VERSION_NEUTRAL })
export class SharePublicController {
  constructor(private readonly images: ImagesService) {}

  @Public()
  @Get(':token')
  resolve(@Param('token') token: string) {
    return this.images.resolveSharedImage(token);
  }
}
