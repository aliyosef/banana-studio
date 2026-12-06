import 'reflect-metadata';
import { join, isAbsolute } from 'node:path';
import { mkdirSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { json, urlencoded, type NextFunction, type Request, type Response } from 'express';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  // Disable the default body parser so we can raise the limit (base64 image
  // uploads via MCP / generation references need more than the 100kb default).
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });
  // A small default everywhere: the 30mb ceiling is needed only by the routes
  // that carry base64 image payloads, and applying it globally let anyone post
  // 30mb to unauthenticated routes such as /auth/login.
  const LARGE_BODY_PATHS = ['/api/v1/mcp', '/api/v1/images', '/api/v1/projects'];
  app.use((req: Request, res: Response, next: NextFunction) => {
    const large = LARGE_BODY_PATHS.some((p) => req.path.startsWith(p));
    json({ limit: large ? '30mb' : '128kb' })(req, res, next);
  });
  app.use(urlencoded({ extended: true, limit: '128kb' }));

  app.useLogger(app.get(Logger));
  const config = app.get(ConfigService);

  // Behind nginx/Caddy, Express otherwise sees the proxy's IP for every client
  // and the per-IP rate limits become one shared bucket any client can exhaust.
  // Left at 0 by default so a directly exposed API cannot be spoofed via
  // X-Forwarded-For; self-hosters set TRUST_PROXY to their number of hops.
  const trustProxy = config.get<number>('trustProxy') ?? 0;
  if (trustProxy > 0) app.set('trust proxy', trustProxy);

  // Serve generated images / uploaded files at /uploads (public, cross-origin).
  const storageDir = config.get<string>('storageDir') ?? './storage';
  const uploadsDir = isAbsolute(storageDir)
    ? join(storageDir, 'uploads')
    : join(process.cwd(), storageDir, 'uploads');
  mkdirSync(join(uploadsDir, 'generated'), { recursive: true });
  app.useStaticAssets(uploadsDir, {
    prefix: '/uploads/',
    setHeaders: (res) => {
      // Public, shareable assets — allow cross-origin <img> and fetch()/download.
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  });

  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1', prefix: 'v' });

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );

  app.enableCors({
    origin: config.get<string>('webOrigin'),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      // NOTE: do NOT enable implicit conversion. With `enableImplicitConversion`,
      // class-transformer coerces every element of an untyped `unknown[]` property
      // to the container type, collapsing arrays of objects (canvas nodes/edges,
      // post metrics, …) into arrays of empty arrays: [[],[],[],[]]. All numeric
      // fields here arrive via JSON bodies already correctly typed, so implicit
      // conversion buys nothing and silently destroys graph data.
    }),
  );

  app.enableShutdownHooks();

  const port = config.get<number>('port') ?? 4000;
  await app.listen(port);
  app.get(Logger).log(`Banana Studio API on http://localhost:${port}/api`);
}

void bootstrap();
