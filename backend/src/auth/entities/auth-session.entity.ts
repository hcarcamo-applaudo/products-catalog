import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn, Unique } from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../accounts/entities/account.entities.js';

@Entity('auth_sessions')
@Unique('uq_auth_sessions_refresh_hash', ['refreshHash'])
export class AuthSession {
  @PrimaryColumn('uuid')
  id!: string;

  @Column('integer', { name: 'user_id' })
  userId!: number;

  @Column('text', { name: 'refresh_hash', select: false })
  refreshHash!: string;

  @Column('timestamptz', { name: 'expires_at' })
  expiresAt!: Date;

  @OneToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'fk_auth_sessions_user' })
  user!: Relation<User>;
}
