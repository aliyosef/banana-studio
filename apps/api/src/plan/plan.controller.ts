import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { PostsService } from './posts.service';
import { EmailTemplatesService } from './email-templates.service';
import { MailerService } from './mailer.service';
import { CreateCampaignDto, UpdateCampaignDto } from './dto/campaign.dto';
import { CreatePostDto, SendReminderDto, UpdatePostDto } from './dto/post.dto';
import { CreateEmailTemplateDto, UpdateEmailTemplateDto } from './dto/email-template.dto';
import { Roles } from '@/auth/roles.decorator';

@Controller()
export class PlanController {
  constructor(
    private readonly campaigns: CampaignsService,
    private readonly posts: PostsService,
    private readonly templates: EmailTemplatesService,
    private readonly mailer: MailerService,
  ) {}

  // ---- SMTP test ----
  @Roles('admin')
  @Post('settings/smtp/test')
  async smtpTest(@Body() body: { to: string }) {
    await this.mailer.send({
      to: body.to,
      subject: 'Banana Studio — SMTP test',
      html: '<h2>SMTP works ✅</h2><p>Your Banana Studio email settings are configured correctly.</p>',
    });
    return { sent: true };
  }

  // ---- Campaigns ----
  @Get('projects/:projectId/campaigns')
  listCampaigns(@Param('projectId') projectId: string) {
    return this.campaigns.listForProject(projectId);
  }

  @Roles('admin', 'member')
  @Post('projects/:projectId/campaigns')
  createCampaign(@Param('projectId') projectId: string, @Body() dto: CreateCampaignDto) {
    return this.campaigns.create(projectId, dto);
  }

  @Roles('admin', 'member')
  @Patch('campaigns/:id')
  updateCampaign(@Param('id') id: string, @Body() dto: UpdateCampaignDto) {
    return this.campaigns.update(id, dto);
  }

  @Roles('admin', 'member')
  @Delete('campaigns/:id')
  @HttpCode(204)
  removeCampaign(@Param('id') id: string) {
    return this.campaigns.remove(id);
  }

  // ---- Posts ----
  @Get('projects/:projectId/posts')
  listPosts(@Param('projectId') projectId: string, @Query('campaignId') campaignId?: string) {
    return this.posts.listForProject(projectId, campaignId);
  }

  @Roles('admin', 'member')
  @Post('projects/:projectId/posts')
  createPost(@Param('projectId') projectId: string, @Body() dto: CreatePostDto) {
    return this.posts.create(projectId, dto);
  }

  @Roles('admin', 'member')
  @Patch('posts/:id')
  updatePost(@Param('id') id: string, @Body() dto: UpdatePostDto) {
    return this.posts.update(id, dto);
  }

  @Roles('admin', 'member')
  @Delete('posts/:id')
  @HttpCode(204)
  removePost(@Param('id') id: string) {
    return this.posts.remove(id);
  }

  @Roles('admin', 'member')
  @Post('posts/:id/remind')
  remind(@Param('id') id: string, @Body() dto: SendReminderDto) {
    return this.posts.sendReminder(id, dto.to);
  }

  // ---- Email templates ----
  @Get('email-templates')
  listTemplates() {
    return this.templates.list();
  }

  @Roles('admin', 'member')
  @Post('email-templates')
  createTemplate(@Body() dto: CreateEmailTemplateDto) {
    return this.templates.create(dto);
  }

  @Roles('admin', 'member')
  @Patch('email-templates/:id')
  updateTemplate(@Param('id') id: string, @Body() dto: UpdateEmailTemplateDto) {
    return this.templates.update(id, dto);
  }

  @Roles('admin', 'member')
  @Delete('email-templates/:id')
  @HttpCode(204)
  removeTemplate(@Param('id') id: string) {
    return this.templates.remove(id);
  }
}
