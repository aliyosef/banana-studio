import { Controller, Get } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Roles } from '@/auth/roles.decorator';
import { NanoBananaService } from './nano-banana.service';

/**
 * GET /api/v1/diagnostics/generation — reports provider state and runs one real
 * Gemini attempt to show why generation is falling back to mock output.
 *
 * Admin-only and tightly throttled on purpose: every call spends the operator's
 * Gemini quota, so an open version of this route is a billable DoS. It also
 * used to return the key tail and absolute server paths; it no longer does.
 */
@Controller('diagnostics')
export class DiagnosticsController {
  constructor(private readonly nano: NanoBananaService) {}

  @Roles('admin')
  @Throttle({ default: { ttl: 60_000, limit: 2 } })
  @Get('generation')
  generation() {
    return this.nano.diagnose();
  }
}
