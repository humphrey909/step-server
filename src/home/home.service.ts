import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { User } from '../entities/user.entity';
import { UserChallenge } from '../entities/user-challenge.entity';
import { ReframeList } from '../entities/reframe-list.entity';
import { FirstStepAction } from '../entities/first-step-action.entity';

export interface HomeResponse {
  user: {
    name: string;
  };
  latest_challenge: {
    id: number;
    challenge_date: Date;
    challenge_record: string;
    mood: string | null;
    status: string;
    analysis: {
      new_aspect: string | null;
      deep_pattern: string | null;
      encouragement: string | null;
      thinking_qna: string | null;
    };
    reframe_list: {
      distortion_word: string;
      distortion_keyword: string;
      signal_type: string;
      distortion_message: string;
    }[];
    first_step: {
      id: number;
      action: string;
      status: string;
      completed_at: Date | null;
    } | null;
  } | null;
  // 이번주 날짜별 도전 횟수 (월~오늘, 도전이 있는 날만)
  recent_week_challenges: {
    date: string; // YYYY-MM-DD
    count: number;
  }[];
  weekly_summary: {
    challenge_count: number;         // 이번주 총 도전 횟수
    first_step_completion_rate: number; // 이번주 첫걸음 완료율 (0~100)
  };
  // 전체 누적 통계
  total_summary: {
    total_challenges_count: number;  // 전체 도전 횟수
    active_dates_count: number;      // 전체 도전한 날짜 수 (중복 제거)
  };
  streak: number;                  // 오늘 포함 연속 도전 일수
  ai_daily_message: null;
}

@Injectable()
export class HomeService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserChallenge)
    private challengeRepository: Repository<UserChallenge>,
    @InjectRepository(ReframeList)
    private reframeRepository: Repository<ReframeList>,
    @InjectRepository(FirstStepAction)
    private firstStepRepository: Repository<FirstStepAction>,
  ) {}

  async getHomeData(userId: number): Promise<HomeResponse> {
    const user = await this.userRepository.findOne({ where: { idx: userId } });
    if (!user) throw new NotFoundException('User not found');

    const [latestChallenge, recentWeekChallenges, weeklySummary, { streak, ...totalSummary }] =
      await Promise.all([
        this.getLatestChallenge(userId),
        this.getRecentWeekChallenges(userId),
        this.getWeeklySummary(userId),
        this.getTotalSummary(userId),
      ]);

    return {
      user: { name: user.name },
      latest_challenge: latestChallenge,
      recent_week_challenges: recentWeekChallenges,
      weekly_summary: weeklySummary,
      total_summary: totalSummary,
      streak,
      ai_daily_message: null,
    };
  }

  private async getLatestChallenge(userId: number): Promise<HomeResponse['latest_challenge']> {
    const challenge = await this.challengeRepository.findOne({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
    });

    if (!challenge) return null;

    const [reframeList, firstStepAction] = await Promise.all([
      this.reframeRepository.find({
        where: { challenge_id: challenge.id },
      }),
      this.firstStepRepository.findOne({
        where: { challenge_id: challenge.id },
      }),
    ]);

    return {
      id: challenge.id,
      challenge_date: challenge.created_at,
      challenge_record: challenge.challenge_record,
      mood: challenge.mood,
      status: challenge.status,
      analysis: {
        new_aspect: challenge.new_aspect,
        deep_pattern: challenge.deep_pattern,
        encouragement: challenge.encouragement,
        thinking_qna: challenge.thinking_qna,
      },
      reframe_list: reframeList.map((r) => ({
        distortion_word: r.distortion_word,
        distortion_keyword: r.distortion_keyword,
        signal_type: r.signal_type,
        distortion_message: r.distortion_message,
      })),
      first_step: firstStepAction ? {
        id: firstStepAction.id,
        action: firstStepAction.action,
        status: firstStepAction.status,
        completed_at: firstStepAction.completed_at,
      } : null,
    };
  }

  // 이번주(월~오늘) 날짜별 도전 횟수 — 도전이 있는 날만 반환
  private async getRecentWeekChallenges(
    userId: number,
  ): Promise<HomeResponse['recent_week_challenges']> {
    const weekStart = this.getWeekStart();

    const rows = await this.challengeRepository
      .createQueryBuilder('uc')
      .select('DATE(uc.created_at)', 'date')
      .addSelect('COUNT(*)', 'count')
      .where('uc.user_id = :userId', { userId })
      .andWhere('uc.created_at >= :weekStart', { weekStart })
      .groupBy('DATE(uc.created_at)')
      .orderBy('date', 'ASC')
      .getRawMany<{ date: string; count: string }>();

    return rows.map((r) => ({ date: r.date, count: Number(r.count) }));
  }

  private async getWeeklySummary(userId: number): Promise<HomeResponse['weekly_summary']> {
    const weekStart = this.getWeekStart();

    const weeklyChallenges = await this.challengeRepository.find({
      where: { user_id: userId, created_at: MoreThanOrEqual(weekStart) },
    });

    const challengeCount = weeklyChallenges.length;

    return { challenge_count: challengeCount, first_step_completion_rate: 0 };
  }

  // 전체 누적 통계 (1년 기준): 총 도전 횟수, 도전한 날짜 수, 스트릭
  private async getTotalSummary(
    userId: number,
  ): Promise<HomeResponse['total_summary'] & { streak: number }> {
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const dateRows = await this.challengeRepository
      .createQueryBuilder('uc')
      .select('DATE(uc.created_at)', 'date')
      .addSelect('COUNT(*)', 'count')
      .where('uc.user_id = :userId', { userId })
      .andWhere('uc.created_at >= :oneYearAgo', { oneYearAgo })
      .groupBy('DATE(uc.created_at)')
      .orderBy('date', 'DESC')
      .getRawMany<{ date: string; count: string }>();

    const totalChallengesCount = dateRows.reduce((sum, r) => sum + Number(r.count), 0);
    const activeDatesCount = dateRows.length;
    const streak = this.computeStreak(dateRows.map((r) => r.date));

    return { total_challenges_count: totalChallengesCount, active_dates_count: activeDatesCount, streak };
  }

  // 날짜 문자열 배열(내림차순)로 연속 스트릭 계산 (DB 루프 없이 메모리에서 처리)
  private computeStreak(dates: string[]): number {
    if (dates.length === 0) return 0;

    const today = this.toDateString(new Date());
    // const dateSet = new Set(dates);
    const dateSet = new Set(
      dates.map(date => this.toDateString(new Date(date)))
    );


      console.log('[streak] dates from DB:', dates);
      console.log('[streak] today:', this.toDateString(new Date()));
      console.log('[streak] today:', dateSet);
      console.log('[streak] today:', today);
      console.log('[streak] today:', dateSet.has(today));

    // 오늘 기록이 없으면 스트릭 0
    if (!dateSet.has(today)) return 0;

    let streak = 0;
    const cursor = new Date();

    while (dateSet.has(this.toDateString(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

     console.log('[streak] today:', streak);

    return streak;
  }

  // 로컬(KST) 기준 YYYY-MM-DD 반환
  // DB가 로컬 시간으로 저장하므로 getFullYear 등 로컬 메서드를 사용
  private toDateString(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // 이번주 월요일 00:00:00 (로컬 시간) 반환
  private getWeekStart(): Date {
    const now = new Date();
    const day = now.getDay(); // 0=일, 1=월, ..., 6=토 (로컬 기준)
    const diff = day === 0 ? 6 : day - 1;
    const monday = new Date(now);
    monday.setDate(now.getDate() - diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  }
}
