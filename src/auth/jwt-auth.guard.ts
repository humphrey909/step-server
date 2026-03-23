import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard } from '@nestjs/passport';
import { RefreshTokenService } from './refresh-token.service';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private refreshTokenService: RefreshTokenService,
    private jwtService: JwtService,
  ) {
    super();
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    if (info?.name === 'TokenExpiredError') {
      const request = context.switchToHttp().getRequest();
      const authHeader: string | undefined = request.headers?.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
      if (token) {
        const decoded = this.jwtService.decode(token) as { sub?: number } | null;
        if (decoded?.sub) {
          this.refreshTokenService.deleteByUserId(decoded.sub).catch(() => {});
        }
      }
    }
    if (err || !user) {
      throw err || new UnauthorizedException();
    }
    return user;
  }
}