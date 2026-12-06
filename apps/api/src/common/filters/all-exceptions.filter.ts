import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

/** TOO_MANY_REQUESTS -> "Too Many Requests". */
function toLabel(constName: string): string {
  return constName
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let error = 'InternalServerError';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      // Default the label from the status: an HttpException whose response is a
      // plain string (ThrottlerException, for one) carries no `error` field,
      // and reporting a 429 as "InternalServerError" is simply wrong.
      error = HttpStatus[status] ? toLabel(HttpStatus[status] as string) : 'Error';
      const resBody = exception.getResponse();
      if (typeof resBody === 'string') {
        message = resBody;
      } else if (typeof resBody === 'object' && resBody !== null) {
        const b = resBody as { message?: string | string[]; error?: string };
        message = b.message ?? exception.message;
        error = b.error ?? error;
      }
    } else if (exception instanceof Error) {
      // Some middleware throws plain Errors that already carry a 4xx status —
      // body-parser's `entity.too.large` is the one that matters here. Honour
      // that status so an oversized body is a 413, not a confusing 500.
      const withStatus = exception as Error & { status?: number; statusCode?: number };
      const declared = withStatus.status ?? withStatus.statusCode;
      if (typeof declared === 'number' && declared >= 400 && declared < 500) {
        status = declared;
        message = declared === 413 ? 'Payload too large' : exception.message;
        error = exception.name;
      } else {
        // Deliberately NOT exception.message. Prisma errors name tables,
        // columns and constraints; fs errors carry absolute paths. Both are
        // logged below with the stack, which is where that detail belongs.
        message = 'Internal server error';
        error = 'InternalServerError';
      }
    }

    if (status >= 500) {
      const detail =
        exception instanceof Error ? exception.message : String(exception);
      this.logger.error(
        `${req.method} ${req.url} -> ${status}: ${detail}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const body: ErrorBody = {
      statusCode: status,
      error,
      message,
      path: req.url,
      timestamp: new Date().toISOString(),
    };
    res.status(status).json(body);
  }
}
