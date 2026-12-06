import { Body, Controller, Get, Patch } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { UpdateSettingsDto } from './dto/settings.dto';
import { Roles } from '@/auth/roles.decorator';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  // Returns masked secrets plus the SMTP host and username — admin-only.
  @Roles('admin')
  @Get()
  get() {
    return this.settings.get();
  }

  /** Secret-free generation defaults — any signed-in user. */
  @Get('defaults')
  defaults() {
    return this.settings.getPublicDefaults();
  }

  @Roles('admin')
  @Patch()
  update(@Body() dto: UpdateSettingsDto) {
    return this.settings.update(dto);
  }
}
