import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('user_challenges')
export class UserChallenge {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'text' })
  challenge_record: string;

  @Column({ nullable: true })
  mood: string;

  @Column({ default: 'pending' })
  status: string; // 'pending', 'analyzed', etc.

  @Column({ nullable: true })
  new_aspect: string;

  @Column({ nullable: true })
  deep_pattern: string;

  @Column({ type: 'text', nullable: true })
  encouragement: string;

  @Column({ type: 'text', nullable: true })
  thinking_qna: string;

  @CreateDateColumn()
  created_at: Date;
}