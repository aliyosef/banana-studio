import { Body, Controller, Get, HttpCode, Post, VERSION_NEUTRAL } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { InstallerService } from './installer.service';
import { DbConfigDto, InstallDto } from './dto/install.dto';
import { Public } from '@/auth/public.decorator';

/**
 * Setup endpoints. All three are public by necessity — nobody can hold a
 * token before the first account exists — so the two that do work are rate
 * limited well below the global ceiling and the service refuses them once the
 * instance is installed.
 */
@Controller({ path: 'install', version: VERSION_NEUTRAL })
export class InstallerController {
  constructor(private readonly installer: InstallerService) {}

  @Public()
  @Get('status')
  status() {
    return this.installer.status();
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(200)
  @Post('test-db')
  testDb(@Body() dto: DbConfigDto) {
    return this.installer.testDb(dto);
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @HttpCode(200)
  @Post()
  install(@Body() dto: InstallDto) {
    return this.installer.install(dto);
  }
}
