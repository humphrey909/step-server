import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { WeeklyReportService } from './weekly-report.service';

@Injectable()
export class WeeklyReportScheduler {
  private readonly logger = new Logger(WeeklyReportScheduler.name);

  constructor(private weeklyReportService: WeeklyReportService) {}

  /**
   * 매주 일요일 00:00 실행
   * 지난 7일(전주 일요일 00:00 ~ 이번 주 토요일 23:59:59)의 데이터로 리포트 생성
   */
  @Cron('0 0 * * 0', { timeZone: 'Asia/Seoul' })
  async handleWeeklyReport(): Promise<void> {
    this.logger.log('[WeeklyReport] 스케줄러 시작');

    const now = new Date();

    // 이번 주 일요일 00:00 → 7일 전 일요일 00:00 ~ 이번 주 일요일 00:00 (exclusive)
    const weekEnd = new Date(now);
    weekEnd.setHours(0, 0, 0, 0);

    const weekStart = new Date(weekEnd);
    weekStart.setDate(weekStart.getDate() - 7);

    await this.weeklyReportService.generateAllUsersWeeklyReport(weekStart, weekEnd);
  }
}
