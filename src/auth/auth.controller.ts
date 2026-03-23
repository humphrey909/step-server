import { Controller, Post, Delete, Get, Body, UseGuards, Request, HttpCode, UnauthorizedException, Logger } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { CreateUserDto } from '../dto/auth/create-user.dto';
import { LoginDto } from '../dto/auth/login.dto';
import { RefreshTokenDto } from '../dto/auth/refresh-token.dto';
import { KakaoLoginDto } from '../dto/auth/kakao-login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { User } from '../entities/user.entity';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private authService: AuthService,
    private userService: UserService,
  ) {}
  @Post('register')
  async register(@Body() createUserDto: CreateUserDto) {
    this.logger.debug('[register] body', createUserDto);
    // 일반 회원가입은 login_company를 'common'으로 설정
    createUserDto.login_company ??= 'common';
    const user = await this.userService.create(createUserDto);
    return { message: 'User registered successfully', user: { idx: user.idx, login_id: user.login_id, name: user.name, email: user.email } };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() loginDto: LoginDto, @Request() req) {
    this.logger.debug('[login] body', loginDto);
    const user = await this.authService.validateUser(loginDto);
    if (!user) {
      throw new UnauthorizedException('이메일 또는 비밀번호가 올바르지 않아요');
    }
    const ip = req.ip || req.connection.remoteAddress;
    const appVersion = req.headers['app-version'] || 'unknown';
    const deviceId = req.headers['device-id'];
    this.logger.debug('[login] headers', {
      ip,
      appVersion,
      deviceId,
    });
    return this.authService.login(user, deviceId, ip, appVersion);
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    this.logger.debug('[refresh] body', refreshTokenDto);
    return this.authService.refreshToken(refreshTokenDto.refresh_token);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async logout(@Body() refreshTokenDto: RefreshTokenDto) {
    this.logger.debug('[logout] body', refreshTokenDto);
    await this.authService.logout(refreshTokenDto.refresh_token);
    return { message: 'Logged out successfully' };
  }

  @Post('kakao')
  @HttpCode(200)
  async kakaoLogin(@Body() body: KakaoLoginDto, @Request() req) {
    this.logger.debug('[kakao] body', body);
    const ip = req.ip || req.connection.remoteAddress;
    const appVersion = req.headers['app-version'] || 'unknown';
    const deviceId = req.headers['device-id'];
    this.logger.debug('[kakao] headers', {
      ip,
      appVersion,
      deviceId,
    });
    return this.authService.kakaoLogin(body.kakao_access_token, deviceId, ip, appVersion);
  }

  /** 저장된 access token 유효성 확인 + 유저 정보 반환 */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async me(@Request() req) {
    const { idx, login_id, name, email } = req.user as User;
    return { idx, login_id, name, email };
  }

  /** 회원 탈퇴: deleted_at 에 현재 시각 기록 (데이터 보존) */
  @Delete('withdraw')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async withdraw(@Body() refreshTokenDto: RefreshTokenDto, @Request() req: { user: User }) {
    const userId = req.user.idx;
    this.logger.debug(`[withdraw] userId=${userId}`);
    await this.authService.logout(refreshTokenDto.refresh_token);
    await this.userService.withdraw(userId);
    return { message: '탈퇴가 완료되었습니다.' };
  }

  /** 앱 재실행 시 access token 유효성 검사 */
  @Get('validate')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  validate(@Request() req) {
    const user = req.user as User;
    this.logger.debug('[validate] user', user);
    const { idx, login_id, name, email } = user;
    return {
      valid: true,
      user: { idx, login_id, name, email },
    };
  }
}
