import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { validateSync, Matches } from 'class-validator';
import { Exclude, Expose, plainToInstance } from 'class-transformer';
import { InvalidEnvironmentError } from '../database/database.config.js';
import { AuthController } from './controllers/auth.controller.js';
import { RolesGuard } from './guards/roles.guard.js';
import { SessionBearerProvider } from './providers/session-bearer.provider.js';
import { SessionRepository } from './repositories/session.repository.js';
import { SessionService } from './services/session.service.js';

@Exclude()
class AuthEnvironment {
  @Expose()
  @Matches(/^[!-~]{32,}$/)
  JWT_SECRET!: string;
}

@Module({
  imports: [
    AuthenticationModule.forRoot({}),
    JwtModule.registerAsync({
      useFactory: () => {
        const env = plainToInstance(AuthEnvironment, { JWT_SECRET: process.env.JWT_SECRET });
        if (validateSync(env).length) throw new InvalidEnvironmentError('Configure JWT_SECRET with at least 32 printable ASCII characters');
        return {
          secret: env.JWT_SECRET,
          signOptions: { algorithm: 'HS256' },
          verifyOptions: { algorithms: ['HS256'] },
        };
      },
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 20 }]),
  ],
  controllers: [AuthController],
  providers: [SessionService, SessionRepository, SessionBearerProvider, RolesGuard],
  exports: [RolesGuard],
})
export class AuthModule {}
