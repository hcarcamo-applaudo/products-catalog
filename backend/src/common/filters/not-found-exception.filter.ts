import { Catch, NotFoundException } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { EntityNotFoundError } from 'typeorm';

@Catch(EntityNotFoundError)
export class NotFoundExceptionFilter extends BaseExceptionFilter {
  override catch(_error: EntityNotFoundError, host: ArgumentsHost) {
    super.catch(new NotFoundException('Recurso no encontrado'), host);
  }
}
