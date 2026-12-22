import {
  AuthenticationError, AuthenticationProvider, AuthenticationRegistry,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { isUUID } from 'class-validator';
import { SessionRepository } from '../repositories/session.repository.js';
import type { SessionUser } from '../repositories/session.repository.js';

@Injectable()
export class SessionBearerProvider extends AuthenticationProvider<SessionUser> {
  constructor(
    registry: AuthenticationRegistry,
    private readonly jwt: JwtService,
    private readonly sessions: SessionRepository,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext) {
    const header = this.header(context, 'authorization');
    if (!header) return null;
    const token = /^Bearer ([^\s,]+)$/i.exec(header)?.[1];
    if (!token) throw new AuthenticationError('Sesión no válida');

    let claims: Record<string, unknown>;
    try {
      claims = await this.jwt.verifyAsync(token);
    } catch (error) {
      if (error instanceof Error && ['JsonWebTokenError', 'NotBeforeError', 'TokenExpiredError'].includes(error.name)) {
        throw new AuthenticationError('Sesión no válida');
      }
      throw error;
    }
    const { sub, sid, exp } = claims;
    if (typeof sub !== 'string' || !/^[1-9][0-9]{0,9}$/.test(sub) || Number(sub) > 2147483647
      || typeof sid !== 'string' || !isUUID(sid, '4') || typeof exp !== 'number') {
      throw new AuthenticationError('Sesión no válida');
    }
    const user = await this.sessions.findActive(Number(sub), sid);
    if (!user) throw new AuthenticationError('Sesión no válida');
    return { user };
  }

  challenge() {
    return 'Bearer';
  }
}
