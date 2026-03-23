import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { FirstStepActionService } from './first-step-action.service';
import { FirstStepActionController } from './first-step-action.controller';
import { FirstStepAction } from '../entities/first-step-action.entity';

@Module({
  imports: [TypeOrmModule.forFeature([FirstStepAction]), AuthModule],
  providers: [FirstStepActionService],
  controllers: [FirstStepActionController],
  exports: [FirstStepActionService],
})
export class FirstStepActionModule {}
