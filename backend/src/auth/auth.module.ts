import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppEnvironment } from '../config/environment.config.js';
import { EnvironmentModule } from '../config/environment.module.js';
import { AuthController } from './controllers/auth.controller.js';
import { RolesGuard } from './guards/roles.guard.js';
import { SessionBearerProvider } from './providers/session-bearer.provider.js';
import { SessionRepository } from './repositories/session.repository.js';
import { SessionService } from './services/session.service.js';

@Module({
  imports: [
    AuthenticationModule.forRoot({}),
    JwtModule.registerAsync({
      imports: [EnvironmentModule],
      inject: [AppEnvironment],
      useFactory: ({ JWT_SECRET }: AppEnvironment) => ({
        secret: JWT_SECRET,
        signOptions: { algorithm: 'HS256' },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 20 }]),
  ],
  controllers: [AuthController],
  providers: [SessionService, SessionRepository, SessionBearerProvider, RolesGuard],
  exports: [RolesGuard],
})
export class AuthModule {}
