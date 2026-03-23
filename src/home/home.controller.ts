import { Controller, Get, Request, UseGuards, Logger } from '@nestjs/common';
import { HomeService } from './home.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('home')
@UseGuards(JwtAuthGuard)
export class HomeController {
  private readonly logger = new Logger(HomeController.name);

  constructor(private homeService: HomeService) {}

  @Get()
  async getHome(@Request() req) {
    const userId = req.user.idx;
    const result = await this.homeService.getHomeData(userId);
    this.logger.log(`=== HOME 데이터 조회 [userId=${userId}] ===`);
    console.log(JSON.stringify(result, null, 2));
    this.logger.log('==========================================');
    return result;
  }
}
