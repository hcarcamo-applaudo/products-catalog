import { randomUUID } from 'node:crypto';
import { Catch, HttpException, Logger } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

@Catch()
export class SafeErrorsFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(SafeErrorsFilter.name);

  override catch(error: unknown, host: ArgumentsHost) {
    if (error instanceof HttpException && error.getStatus() < 500) {
      return super.catch(error, host);
    }

    const incidentId = randomUUID();
    const sqlState: unknown = error instanceof QueryFailedError ? error.driverError.code : undefined;
    this.logger.error({
      incidentId,
      category: error instanceof QueryFailedError ? 'database' : 'request',
      ...(typeof sqlState === 'string' && /^[A-Z0-9]{5}$/.test(sqlState) ? { sqlState } : {}),
    });
    const statusCode = error instanceof HttpException ? error.getStatus() : 500;
    super.catch(new HttpException({ statusCode, message: 'Error inesperado', incidentId }, statusCode), host);
  }
}
