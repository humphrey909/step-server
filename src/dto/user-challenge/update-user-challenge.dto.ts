import { IsOptional, IsString } from 'class-validator';

export class UpdateUserChallengeDto {
  @IsOptional()
  @IsString()
  new_aspect?: string;

  @IsOptional()
  @IsString()
  deep_pattern?: string;

  @IsOptional()
  @IsString()
  encouragement?: string;

  @IsOptional()
  @IsString()
  thinking_qna?: string;

  @IsOptional()
  @IsString()
  status?: string;
}