import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { accessSeconds, sessionMilliseconds } from '../constants/session.constants.js';
import type { LoginDto } from '../dtos/login.dto.js';
import type { SessionTokensDto } from '../dtos/session-tokens.dto.js';
import { SessionRepository } from '../repositories/session.repository.js';
import type { Session } from '../repositories/session.repository.js';

function digest(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function newRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

@Injectable()
export class SessionService {
  private readonly dummyHash = hash(randomBytes(32));

  constructor(private readonly sessions: SessionRepository, private readonly jwt: JwtService) {}

  async login({ username, password }: LoginDto): Promise<SessionTokensDto> {
    const account = await this.sessions.findCredentials(username);
    const valid = await verify(account?.passwordHash ?? await this.dummyHash, password);
    if (!valid || !account) throw new UnauthorizedException('Credenciales inválidas');

    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + sessionMilliseconds);
    const refreshToken = newRefreshToken();
    await this.sessions.replace(account.id, sessionId, digest(refreshToken), expiresAt);
    return this.issue({ ...account, sessionId, expiresAt }, refreshToken);
  }

  async refresh(currentToken: string): Promise<SessionTokensDto> {
    const refreshToken = newRefreshToken();
    const session = await this.sessions.rotate(digest(currentToken), digest(refreshToken));
    if (!session) throw new UnauthorizedException('Sesión no válida');
    return this.issue(session, refreshToken);
  }

  logout(refreshToken: string): Promise<void> {
    return this.sessions.revoke(digest(refreshToken));
  }

  private async issue(session: Session, refreshToken: string): Promise<SessionTokensDto> {
    const iat = Math.floor(Date.now() / 1000);
    const exp = Math.min(iat + accessSeconds, Math.floor(session.expiresAt.valueOf() / 1000));
    return {
      accessToken: await this.jwt.signAsync({ sub: String(session.id), sid: session.sessionId, role: session.role, iat, exp }),
      refreshToken,
      accessExpiresAt: new Date(exp * 1000).toISOString(),
      refreshExpiresAt: session.expiresAt.toISOString(),
      user: { username: session.username, role: session.role },
    };
  }
}
