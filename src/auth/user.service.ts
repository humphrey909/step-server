import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { User } from '../entities/user.entity';
import { CreateUserDto } from '../dto/auth/create-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });
    return this.userRepository.save(user);
  }

  async findByLoginId(login_id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { login_id } });
  }

  async findById(idx: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { idx } });
  }

  async updateLastLogin(idx: number, ip: string, appVersion: string): Promise<void> {
    await this.userRepository.update(idx, {
      last_login_ip: ip,
      app_version: appVersion,
      updated_at: new Date(),
    });
  }

  /** 탈퇴 처리: deleted_at 에 현재 시각 기록 (데이터 보존) */
  async withdraw(idx: number): Promise<void> {
    await this.userRepository.softDelete(idx);
  }

  /** 탈퇴 여부 확인용: deleted_at 포함 조회 */
  async findByLoginIdWithDeleted(login_id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { login_id }, withDeleted: true });
  }

  /** 카카오 로그인용: 이메일 또는 login_id로 기존 유저 조회, 없으면 신규 생성 */
  async findOrCreateKakaoUser(
    loginId: string,
    email: string,
    name: string,
  ): Promise<User> {
    // 이미 동일 이메일로 가입한 유저가 있으면 해당 유저 반환
    const byEmail = await this.userRepository.findOne({ where: { email } });
    if (byEmail) return byEmail;

    const randomPassword = randomBytes(32).toString('hex');
    const hashedPassword = await bcrypt.hash(randomPassword, 10);
    const user = this.userRepository.create({
      login_id: loginId,
      password: hashedPassword,
      name,
      email,
      login_company: 'kakao',
    });
    return this.userRepository.save(user);
  }
}