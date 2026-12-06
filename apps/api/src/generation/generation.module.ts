import { Module } from '@nestjs/common';
import { SettingsModule } from '@/settings/settings.module';
import { NanoBananaService } from './nano-banana.service';
import { GenerationService } from './generation.service';
import { GenerationController } from './generation.controller';
import { DiagnosticsController } from './diagnostics.controller';

@Module({
  imports: [SettingsModule],
  providers: [NanoBananaService, GenerationService],
  controllers: [GenerationController, DiagnosticsController],
  exports: [GenerationService, NanoBananaService],
})
export class GenerationModule {}
