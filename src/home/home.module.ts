import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { HomeService } from './home.service';
import { HomeController } from './home.controller';
import { User } from '../entities/user.entity';
import { UserChallenge } from '../entities/user-challenge.entity';
import { ReframeList } from '../entities/reframe-list.entity';
import { FirstStepAction } from '../entities/first-step-action.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserChallenge, ReframeList, FirstStepAction]), AuthModule],
  providers: [HomeService],
  controllers: [HomeController],
})
export class HomeModule {}
