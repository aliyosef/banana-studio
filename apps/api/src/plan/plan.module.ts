import { Module } from '@nestjs/common';
import { SettingsModule } from '@/settings/settings.module';
import { CampaignsService } from './campaigns.service';
import { PostsService } from './posts.service';
import { EmailTemplatesService } from './email-templates.service';
import { MailerService } from './mailer.service';
import { ReminderService } from './reminder.service';
import { PlanController } from './plan.controller';

@Module({
  imports: [SettingsModule],
  controllers: [PlanController],
  providers: [
    CampaignsService,
    PostsService,
    EmailTemplatesService,
    MailerService,
    ReminderService,
  ],
  exports: [MailerService, CampaignsService, PostsService, EmailTemplatesService],
})
export class PlanModule {}
