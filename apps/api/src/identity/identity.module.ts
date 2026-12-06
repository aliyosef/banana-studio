import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { isAbsolute, join } from 'node:path';
import { IdentityService } from './identity.service';
import { IdentityController } from './identity.controller';

@Module({
  imports: [
    // registerAsync, not register: a bare `process.env.STORAGE_DIR` is read when
    // this file is imported, which happens BEFORE ConfigModule loads .env. With
    // the value set there, multer wrote to ./storage/documents while the rest of
    // the code used the configured directory — uploads split across two places,
    // and a Docker volume mounted at STORAGE_DIR missed the multer files.
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const storageDir = config.get<string>('storageDir') ?? './storage';
        const base = isAbsolute(storageDir) ? storageDir : join(process.cwd(), storageDir);
        return {
          dest: join(base, 'documents'),
          limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
        };
      },
    }),
  ],
  providers: [IdentityService],
  controllers: [IdentityController],
  exports: [IdentityService],
})
export class IdentityModule {}
