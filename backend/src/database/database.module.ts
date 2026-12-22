import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppEnvironment } from '../config/environment.config.js';
import { EnvironmentModule } from '../config/environment.module.js';
import { databaseOptions } from './database.config.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [EnvironmentModule],
      inject: [AppEnvironment],
      useFactory: (env: AppEnvironment) => ({ ...databaseOptions(env), retryAttempts: 1 }),
    }),
  ],
})
export class DatabaseModule {}
