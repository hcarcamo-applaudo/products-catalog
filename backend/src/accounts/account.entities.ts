import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import type { Relation } from 'typeorm';

@Entity('roles')
@Unique('uq_roles_name', ['name'])
export class Role {
  @PrimaryGeneratedColumn('identity', { type: 'integer', name: 'role_id' })
  id!: number;

  @Column('text', { name: 'role_name' })
  name!: string;
}

@Entity('users')
@Unique('uq_users_username', ['username'])
export class User {
  @PrimaryGeneratedColumn('identity', { type: 'integer', name: 'user_id' })
  id!: number;

  @Column('text')
  username!: string;

  @Column('text', { name: 'password_hash', select: false })
  passwordHash!: string;

  @Column('integer', { name: 'role_id' })
  roleId!: number;

  @ManyToOne(() => Role, { nullable: false })
  @JoinColumn({ name: 'role_id', foreignKeyConstraintName: 'fk_users_role' })
  role!: Relation<Role>;
}
