import {
  Controller,
  Patch,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { FirstStepActionService } from './first-step-action.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('first-step-actions')
@UseGuards(JwtAuthGuard)
export class FirstStepActionController {
  constructor(private firstStepActionService: FirstStepActionService) {}

  /** PATCH /first-step-actions/:id/complete — 첫걸음 완료 처리 */
  @Patch(':id/complete')
  async complete(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { idx: number } },
  ) {
    const action = await this.firstStepActionService.findById(id);
    if (!action) {
      throw new NotFoundException('First step action not found');
    }

    // challenge.user_id 로 본인 소유 여부 검증
    if (action.challenge.user_id !== req.user.idx) {
      throw new ForbiddenException('접근 권한이 없습니다.');
    }

    const updated = await this.firstStepActionService.complete(id);
    return { message: '첫걸음을 완료했습니다.', first_step_action: updated };
  }
}
