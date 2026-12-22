import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface SessionUser {
  id: number;
  username: string;
  role: string;
}

interface Credentials extends SessionUser {
  passwordHash: string;
}

export interface Session extends SessionUser {
  sessionId: string;
  expiresAt: Date;
}

@Injectable()
export class SessionRepository {
  constructor(private readonly db: DataSource) {}

  async findCredentials(username: string): Promise<Credentials | undefined> {
    const [account]: Credentials[] = await this.db.query(`
      SELECT u.user_id AS id, u.username, r.role_name AS role, u.password_hash AS "passwordHash"
      FROM users u JOIN roles r USING (role_id) WHERE u.username = $1
    `, [username]);
    return account;
  }

  async replace(userId: number, sessionId: string, refreshHash: string, expiresAt: Date): Promise<void> {
    await this.db.query(`
      INSERT INTO auth_sessions (id, user_id, refresh_hash, expires_at) VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id) DO UPDATE SET
        id = EXCLUDED.id, refresh_hash = EXCLUDED.refresh_hash, expires_at = EXCLUDED.expires_at
    `, [sessionId, userId, refreshHash, expiresAt]);
  }

  async findActive(userId: number, sessionId: string): Promise<SessionUser | undefined> {
    const [account]: SessionUser[] = await this.db.query(`
      SELECT u.user_id AS id, u.username, r.role_name AS role
      FROM auth_sessions s JOIN users u USING (user_id) JOIN roles r USING (role_id)
      WHERE s.id = $1 AND s.user_id = $2 AND s.expires_at > CURRENT_TIMESTAMP
    `, [sessionId, userId]);
    return account;
  }

  async rotate(currentHash: string, nextHash: string): Promise<Session | undefined> {
    const [sessions]: [Session[], number] = await this.db.query(`
      UPDATE auth_sessions s SET refresh_hash = $2
      FROM users u JOIN roles r USING (role_id)
      WHERE s.refresh_hash = $1 AND s.expires_at > CURRENT_TIMESTAMP AND s.user_id = u.user_id
      RETURNING s.id AS "sessionId", s.expires_at AS "expiresAt",
                u.user_id AS id, u.username, r.role_name AS role
    `, [currentHash, nextHash]);
    return sessions[0];
  }

  async revoke(refreshHash: string): Promise<void> {
    await this.db.query('DELETE FROM auth_sessions WHERE refresh_hash = $1', [refreshHash]);
  }
}
