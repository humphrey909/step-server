import { Injectable, UnauthorizedException, ForbiddenException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from './user.service';
import { RefreshTokenService } from './refresh-token.service';
import { LoginDto } from '../dto/auth/login.dto';
import { User } from '../entities/user.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private refreshTokenService: RefreshTokenService,
    private jwtService: JwtService,
  ) {}

  async validateUser(loginDto: LoginDto): Promise<User | null> {
    const user = await this.userService.findByLoginId(loginDto.login_id);
    if (user && await bcrypt.compare(loginDto.password, user.password)) {
      return user;
    }

    // 비밀번호가 틀렸거나 유저가 없는 경우 — 탈퇴 여부 추가 확인
    const deletedUser = await this.userService.findByLoginIdWithDeleted(loginDto.login_id);
    if (deletedUser?.deleted_at) {
      throw new ForbiddenException('탈퇴회원입니다. 관리자에게 문의 해주세요.');
    }

    return null;
  }

  async login(user: User, deviceId?: string, ip?: string, appVersion?: string) {
    // 이미 로그인된 활성 세션이 있으면 차단
    const activeSession = await this.refreshTokenService.findActiveByUserId(user.idx);
    if (activeSession) {
      throw new ConflictException('이미 다른 기기에서 로그인되어 있습니다. 먼저 로그아웃 후 시도해주세요.');
    }

    const payload = { sub: user.idx, login_id: user.login_id };
    const accessToken = this.jwtService.sign(payload);
    const refreshTokenValue = this.jwtService.sign(payload, { expiresIn: '7d' });

    await this.refreshTokenService.create(user.idx, refreshTokenValue, deviceId);

    if (ip && appVersion) {
      await this.userService.updateLastLogin(user.idx, ip, appVersion);
    }

    return {
      access_token: accessToken,
      refresh_token: refreshTokenValue,
    };
  }

  async refreshToken(refreshTokenValue: string) {
    const refreshToken = await this.refreshTokenService.findByToken(refreshTokenValue);
    if (!refreshToken || refreshToken.expires_at < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const payload = { sub: refreshToken.user.idx, login_id: refreshToken.user.login_id };
    const newAccessToken = this.jwtService.sign(payload);

    return {
      access_token: newAccessToken,
    };
  }

  async logout(refreshTokenValue: string) {
    await this.refreshTokenService.deleteByToken(refreshTokenValue);
  }

  /** 카카오 액세스 토큰으로 유저 인증 후 JWT 발급 */
  async kakaoLogin(
    kakaoAccessToken: string,
    deviceId?: string,
    ip?: string,
    appVersion?: string,
  ) {
    const kakaoRes = await fetch('https://kapi.kakao.com/v2/user/me', {
      headers: { Authorization: `Bearer ${kakaoAccessToken}` },
    });

    if (!kakaoRes.ok) {
      throw new UnauthorizedException('유효하지 않은 카카오 토큰입니다');
    }

    const kakaoData = (await kakaoRes.json()) as any;
    const kakaoId   = String(kakaoData.id);
    const loginId   = `kakao_${kakaoId}`;
    const email     = kakaoData.kakao_account?.email ?? `${loginId}@kakao.local`;
    const name      = kakaoData.kakao_account?.profile?.nickname ?? '카카오 사용자';

    // 탈퇴 회원 체크 (deleted_at 포함 조회)
    const existingUser = await this.userService.findByLoginIdWithDeleted(loginId);
    if (existingUser?.deleted_at) {
      throw new ForbiddenException('탈퇴회원입니다. 관리자에게 문의 해주세요.');
    }

    let user = await this.userService.findByLoginId(loginId);
    if (!user) {
      user = await this.userService.findOrCreateKakaoUser(loginId, email, name);
    }

    return this.login(user, deviceId, ip, appVersion);
  }
}