import { Controller, Get, UseGuards, Request, Logger } from '@nestjs/common';
import { WeeklyReportService } from './weekly-report.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('weekly-reports')
@UseGuards(JwtAuthGuard)
export class WeeklyReportController {
  private readonly logger = new Logger(WeeklyReportController.name);

  constructor(private weeklyReportService: WeeklyReportService) {}

  /** GET /weekly-reports — 내 전체 주간 리포트 목록 (최신순) */
  @Get()
  async findAll(@Request() req: { user: { idx: number } }) {
    const userId = req.user.idx;
    const reports = await this.weeklyReportService.findByUserId(userId);
    this.logger.log(`[GET /weekly-reports] userId=${userId}, count=${reports.length}`);
    return reports;
  }

  /** GET /weekly-reports/latest — 가장 최근 주간 리포트 */
  @Get('latest')
  async findLatest(@Request() req: { user: { idx: number } }) {
    const userId = req.user.idx;
    const report = await this.weeklyReportService.findLatestByUserId(userId);
    this.logger.log(`[GET /weekly-reports/latest] userId=${userId}, found=${!!report}`);
    return report ?? { message: '아직 생성된 리포트가 없습니다.' };
  }
}
