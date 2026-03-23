import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReframeListService } from './reframe-list.service';
import { ReframeList } from '../entities/reframe-list.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ReframeList])],
  providers: [ReframeListService],
  exports: [ReframeListService],
})
export class ReframeListModule {}
