import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReframeList } from '../entities/reframe-list.entity';

export type ReframeKeyword = {
  distortion_word: string;
  distortion_keyword: string;
  signal_type: string;
  distortion_message: string;
};

@Injectable()
export class ReframeListService {
  constructor(
    @InjectRepository(ReframeList)
    private reframeListRepository: Repository<ReframeList>,
  ) {}

  async saveKeywords(
    userId: number,
    challengeId: number,
    keywords: ReframeKeyword[],
  ): Promise<ReframeList[]> {
    const records = keywords.map((keyword) =>
      this.reframeListRepository.create({
        user_id: userId,
        challenge_id: challengeId,
        distortion_word: keyword.distortion_word,
        distortion_keyword: keyword.distortion_keyword,
        signal_type: keyword.signal_type,
        distortion_message: keyword.distortion_message,
      }),
    );

    return this.reframeListRepository.save(records);
  }

  async findByChallenge(challengeId: number): Promise<ReframeList[]> {
    return this.reframeListRepository.find({ where: { challenge_id: challengeId } });
  }

  async findByUser(userId: number): Promise<ReframeList[]> {
    return this.reframeListRepository.find({ where: { user_id: userId } });
  }
}
