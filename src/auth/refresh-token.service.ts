import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { RefreshToken } from '../entities/refresh-token.entity';

@Injectable()
export class RefreshTokenService {
  constructor(
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  /** 해당 유저의 활성 세션(만료 전) 조회 */
  async findActiveByUserId(userId: number): Promise<RefreshToken | null> {
    return this.refreshTokenRepository.findOne({
      where: { user_id: userId, expires_at: MoreThan(new Date()) },
    });
  }

  /** 해당 유저의 모든 토큰 삭제 */
  async deleteByUserId(userId: number): Promise<void> {
    await this.refreshTokenRepository.delete({ user_id: userId });
  }

  async create(userId: number, tokenValue: string, deviceId?: string): Promise<RefreshToken> {
    // 기존 토큰 전부 제거 후 신규 생성 → user_id 중복 방지
    await this.deleteByUserId(userId);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    const refreshToken = this.refreshTokenRepository.create({
      user_id: userId,
      token_value: tokenValue,
      device_id: deviceId,
      expires_at: expiresAt,
    });
    return this.refreshTokenRepository.save(refreshToken);
  }

  async findByToken(tokenValue: string): Promise<RefreshToken | null> {
    return this.refreshTokenRepository.findOne({
      where: { token_value: tokenValue },
      relations: ['user'],
    });
  }

  async deleteByToken(tokenValue: string): Promise<void> {
    await this.refreshTokenRepository.delete({ token_value: tokenValue });
  }

  async deleteExpiredTokens(): Promise<void> {
    await this.refreshTokenRepository
      .createQueryBuilder()
      .delete()
      .from(RefreshToken)
      .where('expires_at < :now', { now: new Date() })
      .execute();
  }
}