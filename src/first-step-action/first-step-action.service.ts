import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FirstStepAction } from '../entities/first-step-action.entity';

export type FirstStepActionData = {
  action: string;
  estimated_minutes?: number;
  preparation?: string;
  private?: boolean;
  why?: string;
  status?: string;
  completed_at?: Date;
};

@Injectable()
export class FirstStepActionService {
  constructor(
    @InjectRepository(FirstStepAction)
    private firstStepActionRepository: Repository<FirstStepAction>,
  ) {}

  async create(challengeId: number, data: FirstStepActionData): Promise<FirstStepAction> {
    const record = this.firstStepActionRepository.create({
      challenge_id: challengeId,
      action: data.action,
      estimated_minutes: data.estimated_minutes,
      preparation: data.preparation,
      private: data.private ?? false,
      why: data.why,
      status: data.status ?? 'pending',
      completed_at: data.completed_at,
    });
    return this.firstStepActionRepository.save(record);
  }

  async findByChallenge(challengeId: number): Promise<FirstStepAction[]> {
    return this.firstStepActionRepository.find({ where: { challenge_id: challengeId } });
  }

  async findById(id: number): Promise<FirstStepAction | null> {
    return this.firstStepActionRepository.findOne({
      where: { id },
      relations: ['challenge'],
    });
  }

  /** 첫걸음 완료 처리: status → completed, completed_at → 현재 시각 */
  async complete(id: number): Promise<FirstStepAction | null> {
    await this.firstStepActionRepository.update(id, {
      status: 'completed',
      completed_at: new Date(),
    });
    return this.findById(id);
  }
}