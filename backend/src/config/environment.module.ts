import { Module } from '@nestjs/common';
import { AppEnvironment, readAppEnvironment } from './environment.config.js';

@Module({
  providers: [{ provide: AppEnvironment, useFactory: () => readAppEnvironment(process.env) }],
  exports: [AppEnvironment],
})
export class EnvironmentModule {}
