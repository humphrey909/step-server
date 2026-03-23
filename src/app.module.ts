import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UserChallengeModule } from './user-challenge/user-challenge.module';
import { HomeModule } from './home/home.module';
import { WeeklyReportModule } from './weekly-report/weekly-report.module';
import { WeeklyReport } from './entities/weekly-report.entity';
import { User } from './entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { UserChallenge } from './entities/user-challenge.entity';
import { ReframeList } from './entities/reframe-list.entity';
import { FirstStepAction } from './entities/first-step-action.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Use `.env.prod` when NODE_ENV indicates production, otherwise fall back to `.env.dev`.
      envFilePath: `.env.${['prod', 'production'].includes(
        (process.env.NODE_ENV ?? '').toLowerCase(),
      )
        ? 'prod'
        : 'dev'}`,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const envSync = config.get<string>('DB_SYNCHRONIZE');
        const isProd = ['prod', 'production'].includes(
          (process.env.NODE_ENV ?? '').toLowerCase(),
        );
        return {
          type: 'mysql' as const,
          host: config.get<string>('DB_HOST', 'localhost'),
          port: Number(config.get<string>('DB_PORT', '3306')),
          username: config.get<string>('DB_USER', 'root'),
          password: config.get<string>('DB_PASSWORD', ''),
          database: config.get<string>('DB_NAME', 'step'),
          entities: [User, RefreshToken, UserChallenge, ReframeList, FirstStepAction, WeeklyReport],
          synchronize:
            envSync != null
              ? ['true', '1', 'yes'].includes(envSync.toLowerCase())
              : !isProd,
        };
      },
    }),
    ScheduleModule.forRoot(),
    AuthModule,
    UserChallengeModule,
    HomeModule,
    WeeklyReportModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
