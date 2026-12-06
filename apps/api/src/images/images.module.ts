import { Module } from '@nestjs/common';
import { ImagesService } from './images.service';
import { ImagesController, SharePublicController } from './images.controller';

@Module({
  providers: [ImagesService],
  controllers: [ImagesController, SharePublicController],
  exports: [ImagesService],
})
export class ImagesModule {}
