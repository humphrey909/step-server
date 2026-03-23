import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { UserChallengeService } from './user-challenge.service';
import { UserChallengeController } from './user-challenge.controller';
import { UserChallenge } from '../entities/user-challenge.entity';
import { ReframeListModule } from '../reframe-list/reframe-list.module';
import { FirstStepActionModule } from '../first-step-action/first-step-action.module';
import { GptModule } from '../gpt/gpt.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserChallenge]),
    AuthModule,
    ReframeListModule,
    FirstStepActionModule,
    GptModule,
  ],
  providers: [UserChallengeService],
  controllers: [UserChallengeController],
})
export class UserChallengeModule {}