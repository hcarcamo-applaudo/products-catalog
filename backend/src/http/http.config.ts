import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SafeErrorsFilter } from './safe-errors.filter.js';

export function configureHttp(app: INestApplication) {
  app.useGlobalFilters(new SafeErrorsFilter(app.get(HttpAdapterHost).httpAdapter));
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
  }));
  const options = new DocumentBuilder().setTitle('Catálogo UPC').setVersion('1').addBearerAuth().build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, options), {
    swaggerOptions: { persistAuthorization: false },
  });
}
