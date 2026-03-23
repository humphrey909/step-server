import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateUserChallengeDto {
  @IsNotEmpty()
  @IsString()
  challenge_record: string;

  @IsOptional()
  @IsString()
  mood?: string;

  @IsOptional()
  @IsString()
  status?: string;
}