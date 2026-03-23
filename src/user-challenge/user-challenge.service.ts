import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserChallenge } from '../entities/user-challenge.entity';
import { CreateUserChallengeDto } from '../dto/user-challenge/create-user-challenge.dto';
import { UpdateUserChallengeDto } from '../dto/user-challenge/update-user-challenge.dto';
import { ReframeListService, ReframeKeyword } from '../reframe-list/reframe-list.service';
import { FirstStepActionService, FirstStepActionData } from '../first-step-action/first-step-action.service';
import { GptService } from '../gpt/gpt.service';

@Injectable()
export class UserChallengeService {
  private readonly logger = new Logger(UserChallengeService.name);

  constructor(
    @InjectRepository(UserChallenge)
    private userChallengeRepository: Repository<UserChallenge>,
    private reframeListService: ReframeListService,
    private firstStepActionService: FirstStepActionService,
    private gptService: GptService,
  ) {}

  async create(userId: number, createDto: CreateUserChallengeDto): Promise<UserChallenge> {
    const challenge = this.userChallengeRepository.create({
      user_id: userId,
      challenge_record: createDto.challenge_record,
      mood: createDto.mood,
      status: createDto.status || 'pending',
    });
    const savedChallenge = await this.userChallengeRepository.save(challenge);

    // AI 분석을 비동기로 시작
    this.analyzeChallenge(userId, savedChallenge.id, savedChallenge.challenge_record, savedChallenge.mood);

    return savedChallenge;
  }

  async findById(id: number): Promise<UserChallenge | null> {
    return this.userChallengeRepository.findOne({ where: { id } });
  }

  async findByIdWithDistortions(id: number): Promise<(UserChallenge & {
    distortions: { distortion_keyword: string; distortion_word: string; signal_type: string; distortion_message: string }[];
    first_step_actions: { action: string; why: string; estimated_minutes: number; preparation: string }[];
  }) | null> {
    const challenge = await this.userChallengeRepository.findOne({ where: { id } });
    if (!challenge) return null;
    const [distortions, firstStepActions] = await Promise.all([
      this.reframeListService.findByChallenge(id),
      this.firstStepActionService.findByChallenge(id),
    ]);
    return {
      ...challenge,
      distortions: distortions.map(d => ({
        distortion_keyword: d.distortion_keyword,
        distortion_word: d.distortion_word,
        signal_type: d.signal_type,
        distortion_message: d.distortion_message,
      })),
      first_step_actions: firstStepActions.map(a => ({
        action: a.action,
        why: a.why ?? '',
        estimated_minutes: a.estimated_minutes,
        preparation: a.preparation ?? '',
      })),
    };
  }

  async findByUserId(userId: number): Promise<UserChallenge[]> {
    return this.userChallengeRepository.find({ where: { user_id: userId } });
  }

  async update(id: number, updateDto: UpdateUserChallengeDto): Promise<UserChallenge | null> {
    await this.userChallengeRepository.update(id, updateDto);
    return this.findById(id);
  }

  private async analyzeChallenge(
    userId: number,
    challengeId: number,
    challengeRecord: string,
    mood: string,
  ): Promise<void> {
    try {
      const analysis = await this.gptService.analyzeCbt(challengeRecord, mood);

      const keywords: ReframeKeyword[] = analysis.distortions.map((d) => ({
        distortion_word: d.distortion_word,
        distortion_keyword: d.keyword,
        signal_type: d.signal_type,
        distortion_message: d.message,
      }));

      const actions: FirstStepActionData[] = [
        {
          action: analysis.first_step,
          estimated_minutes: Number.isFinite(Number(analysis.first_step_estimated_minutes))
            ? Number(analysis.first_step_estimated_minutes)
            : 5,
          preparation: analysis.preparation ?? '',
          private: false,
          why: analysis.why ?? '',
          status: 'pending',
        },
      ];

      const updateDto: UpdateUserChallengeDto = {
        new_aspect: analysis.new_aspect,
        deep_pattern: analysis.deep_pattern,
        encouragement: analysis.encouragement,
        thinking_qna: analysis.thinking_qna,
        status: 'analyzed',
      }; 

      await this.reframeListService.saveKeywords(userId, challengeId, keywords);
      await Promise.all(actions.map((action) => this.firstStepActionService.create(challengeId, action)));
      await this.update(challengeId, updateDto);
    } catch (error) {
      this.logger.error('GPT 분석 실패', error);
      await this.update(challengeId, { status: 'analysis_failed' });
    }
  }
}