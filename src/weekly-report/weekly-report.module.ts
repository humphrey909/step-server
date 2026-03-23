import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { WeeklyReportService } from './weekly-report.service';
import { WeeklyReportScheduler } from './weekly-report.scheduler';
import { WeeklyReportController } from './weekly-report.controller';
import { WeeklyReport } from '../entities/weekly-report.entity';
import { User } from '../entities/user.entity';
import { UserChallenge } from '../entities/user-challenge.entity';
import { ReframeList } from '../entities/reframe-list.entity';
import { FirstStepAction } from '../entities/first-step-action.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([WeeklyReport, User, UserChallenge, ReframeList, FirstStepAction]),
    AuthModule,
  ],
  providers: [WeeklyReportService, WeeklyReportScheduler],
  controllers: [WeeklyReportController],
})
export class WeeklyReportModule {}
