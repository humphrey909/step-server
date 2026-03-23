import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('weekly_report')
export class WeeklyReport {
  @PrimaryGeneratedColumn()
  idx: number;

  @Column({ length: 50 })
  user_id: string; // users.idx를 문자열로 저장

  @Column({ default: 0 })
  weekly_attempt_count: number;

  @Column({ type: 'float', default: 0.0 })
  weekly_completion_rate: number;

  @Column({ type: 'float', default: 0.0 })
  growth_score: number;

  @Column({ length: 100, nullable: true })
  top_pattern_keyword: string;

  @Column({ default: 0 })
  top_pattern_count: number;

  @Column({ type: 'text', nullable: true })
  core_belief: string;

  @Column({ type: 'text', nullable: true })
  reframe_suggestion: string;

  @Column({ type: 'float', default: 0.0 })
  action_conversion_rate: number;

  @CreateDateColumn()
  created_at: Date;
}
