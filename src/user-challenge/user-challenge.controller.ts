import { Controller, Post, Get, Body, UseGuards, Request, Param, Logger, NotFoundException, ParseIntPipe } from '@nestjs/common';
import { UserChallengeService } from './user-challenge.service';
import { CreateUserChallengeDto } from '../dto/user-challenge/create-user-challenge.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('user-challenges')
@UseGuards(JwtAuthGuard)
export class UserChallengeController {
  private readonly logger = new Logger(UserChallengeController.name);

  constructor(private userChallengeService: UserChallengeService) {}

  @Post()
  async create(@Body() createDto: CreateUserChallengeDto, @Request() req) {
    const userId = req.user.idx;
    this.logger.log(`[POST /user-challenges] userId=${userId}, body=${JSON.stringify(createDto)}`);

    try {
      const challenge = await this.userChallengeService.create(userId, createDto);
      this.logger.log(`[POST /user-challenges] 저장 완료, userId=${userId}`);
      this.logger.log(`[POST /user-challenges] 저장 완료, challenge=${challenge.id}`);

      return { message: 'Challenge submitted successfully', challenge };
    } catch (error) {
      // Ensure we always log the error so we can diagnose failures.
      this.logger.error(
        `[POST /user-challenges] error userId=${userId}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  @Get()
  async findByUser(@Request() req) {
    const userId = req.user.idx;
    const challenges = await this.userChallengeService.findByUserId(userId);
    return challenges;
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @Request() req) {
    const challenge = await this.userChallengeService.findByIdWithDistortions(id);
    if (!challenge || challenge.user_id !== req.user.idx) {
      throw new NotFoundException('Challenge not found');
    }
    return challenge;
  }
}