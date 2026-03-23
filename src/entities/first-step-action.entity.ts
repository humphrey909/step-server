import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { UserChallenge } from './user-challenge.entity';

@Entity('first_step_actions')
export class FirstStepAction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  challenge_id: number;

  @ManyToOne(() => UserChallenge)
  @JoinColumn({ name: 'challenge_id' })
  challenge: UserChallenge;

  @Column({ type: 'text' })
  action: string;

  @Column({ nullable: true })
  estimated_minutes: number;

  @Column({ type: 'text' })
  preparation: string;

  @Column({ default: false })
  private: boolean;

  @Column({ type: 'text', nullable: true })
  why: string;

  @Column({ default: 'pending' })
  status: string;

  @Column({ nullable: true })
  completed_at: Date;

  @CreateDateColumn()
  created_at: Date;
}