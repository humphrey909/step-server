import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { UserChallenge } from './user-challenge.entity';

@Entity('reframe_list')
export class ReframeList {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column()
  challenge_id: number;

  @ManyToOne(() => UserChallenge)
  @JoinColumn({ name: 'challenge_id' })
  challenge: UserChallenge;

  @Column({ nullable: true })
  distortion_word: string;

  @Column({ nullable: true })
  signal_type: string;

  @Column({ nullable: true })
  distortion_keyword: string;

  @Column({ type: 'text', nullable: true })
  distortion_message: string;

  @CreateDateColumn()
  created_at: Date;
}