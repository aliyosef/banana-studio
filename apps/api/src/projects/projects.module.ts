import { Module } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { ImagesModule } from '@/images/images.module';

@Module({
  // ImagesService owns the on-disk files a project's images point at, and
  // deleting a project has to remove them before the DB cascade runs.
  imports: [ImagesModule],
  providers: [ProjectsService],
  controllers: [ProjectsController],
  exports: [ProjectsService],
})
export class ProjectsModule {}
