import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual } from 'typeorm';
import { WeeklyReport } from '../entities/weekly-report.entity';
import { User } from '../entities/user.entity';
import { UserChallenge } from '../entities/user-challenge.entity';
import { ReframeList } from '../entities/reframe-list.entity';
import { FirstStepAction } from '../entities/first-step-action.entity';

@Injectable()
export class WeeklyReportService {
  private readonly logger = new Logger(WeeklyReportService.name);

  constructor(
    @InjectRepository(WeeklyReport)
    private weeklyReportRepository: Repository<WeeklyReport>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserChallenge)
    private challengeRepository: Repository<UserChallenge>,
    @InjectRepository(ReframeList)
    private reframeRepository: Repository<ReframeList>,
    @InjectRepository(FirstStepAction)
    private firstStepRepository: Repository<FirstStepAction>,
  ) {}

  /** 스케줄러 진입점: 모든 활성 유저의 주간 리포트 일괄 생성 */
  async generateAllUsersWeeklyReport(weekStart: Date, weekEnd: Date): Promise<void> {
    const users = await this.userRepository.find();
    this.logger.log(`[WeeklyReport] 리포트 생성 시작 — 대상 유저 ${users.length}명 | 기간: ${weekStart.toISOString()} ~ ${weekEnd.toISOString()}`);

    for (const user of users) {
      try {
        await this.generateForUser(user.idx, weekStart, weekEnd);
        this.logger.log(`[WeeklyReport] userId=${user.idx} 완료`);
      } catch (err) {
        this.logger.error(`[WeeklyReport] userId=${user.idx} 실패`, err);
      }
    }

    this.logger.log('[WeeklyReport] 전체 리포트 생성 완료');
  }

  private async generateForUser(userId: number, weekStart: Date, weekEnd: Date): Promise<void> {
    // 1. 이번 주 도전 기록
    const weeklyChallenges = await this.challengeRepository.find({
      where: { user_id: userId, created_at: Between(weekStart, weekEnd) },
    });

    const weeklyAttemptCount = weeklyChallenges.length;
    const challengeIds = weeklyChallenges.map((c) => c.id);

    // 2. 이번 주 첫걸음 완료율
    let weeklyCompletionRate = 0;
    let completedFirstStepCount = 0;
    let totalFirstStepCount = 0;

    if (challengeIds.length > 0) {
      const firstSteps = await this.firstStepRepository
        .createQueryBuilder('fsa')
        .where('fsa.challenge_id IN (:...ids)', { ids: challengeIds })
        .getMany();

      totalFirstStepCount = firstSteps.length;
      completedFirstStepCount = firstSteps.filter((f) => f.status === 'completed').length;

      if (totalFirstStepCount > 0) {
        weeklyCompletionRate = completedFirstStepCount / totalFirstStepCount;
      }
    }

    // 3. 성장 점수: 이번 달 도전 횟수 × 완료율
    const monthStart = new Date(weekEnd);
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const monthlyChallengeCount = await this.challengeRepository.count({
      where: { user_id: userId, created_at: MoreThanOrEqual(monthStart) },
    });
    const growthScore = monthlyChallengeCount * weeklyCompletionRate;

    // 4. 이번 주 왜곡 패턴 분석
    let topPatternKeyword: string | null = null;
    let topPatternCount = 0;
    let coreBeliefs: string[] = [];
    let actionConversionRate = 0;

    if (challengeIds.length > 0) {
      const reframeEntries = await this.reframeRepository
        .createQueryBuilder('rl')
        .where('rl.challenge_id IN (:...ids)', { ids: challengeIds })
        .getMany();

      // 가장 많이 감지된 왜곡 키워드
      const keywordCount = new Map<string, number>();
      for (const entry of reframeEntries) {
        if (entry.distortion_keyword) {
          keywordCount.set(
            entry.distortion_keyword,
            (keywordCount.get(entry.distortion_keyword) ?? 0) + 1,
          );
        }
      }

      if (keywordCount.size > 0) {
        const sorted = [...keywordCount.entries()].sort((a, b) => b[1] - a[1]);
        topPatternKeyword = sorted[0][0];
        topPatternCount = sorted[0][1];
      }

      // 실행 전환율: 완료된 첫걸음 수 / 전체 왜곡 감지 수
      if (reframeEntries.length > 0) {
        actionConversionRate = completedFirstStepCount / reframeEntries.length;
      }

      // 핵심 신념: 이번 주 분석된 deep_pattern 수집
      coreBeliefs = weeklyChallenges
        .map((c) => c.deep_pattern)
        .filter((p): p is string => !!p);
    }

    // 5. 리프레임 제안: 이번 주 new_aspect 수집
    const reframeSuggestions = weeklyChallenges
      .map((c) => c.new_aspect)
      .filter((n): n is string => !!n);

    await this.weeklyReportRepository.save(
      this.weeklyReportRepository.create({
        user_id: String(userId),
        weekly_attempt_count: weeklyAttemptCount,
        weekly_completion_rate: Math.round(weeklyCompletionRate * 1000) / 1000,
        growth_score: Math.round(growthScore * 100) / 100,
        top_pattern_keyword: topPatternKeyword ?? undefined,
        top_pattern_count: topPatternCount,
        core_belief: coreBeliefs.join('\n\n') || undefined,
        reframe_suggestion: reframeSuggestions.join('\n\n') || undefined,
        action_conversion_rate: Math.round(actionConversionRate * 1000) / 1000,
      }),
    );
  }

  /** 특정 유저의 전체 주간 리포트 목록 (최신순) */
  async findByUserId(userId: number): Promise<WeeklyReport[]> {
    return this.weeklyReportRepository.find({
      where: { user_id: String(userId) },
      order: { created_at: 'DESC' },
    });
  }

  /** 특정 유저의 가장 최근 주간 리포트 */
  async findLatestByUserId(userId: number): Promise<WeeklyReport | null> {
    return this.weeklyReportRepository.findOne({
      where: { user_id: String(userId) },
      order: { created_at: 'DESC' },
    });
  }
}
