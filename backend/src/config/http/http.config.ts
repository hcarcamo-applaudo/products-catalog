import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NotFoundExceptionFilter } from '../../common/filters/not-found-exception.filter.js';
import { SafeErrorsFilter } from '../../common/filters/safe-errors.filter.js';

export function configureHttp(app: INestApplication) {
  const { httpAdapter } = app.get(HttpAdapterHost);
  // Nest checks the last global filter first.
  app.useGlobalFilters(new SafeErrorsFilter(httpAdapter), new NotFoundExceptionFilter(httpAdapter));
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    validationError: { target: false, value: false },
  }));
  const options = new DocumentBuilder()
    .setTitle('Catálogo UPC')
    .setDescription('La API ignora las propiedades no declaradas en los DTO de entrada y valida las declaradas.')
    .setVersion('1').addBearerAuth().build();
  SwaggerModule.setup('docs', app, () => {
    const document = SwaggerModule.createDocument(app, options);
    for (const [path, summary, mediaType, type] of [
      ['/docs', 'Abrir la documentación interactiva', 'text/html', 'string'],
      ['/docs-json', 'Obtener el documento OpenAPI en JSON', 'application/json', 'object'],
      ['/docs-yaml', 'Obtener el documento OpenAPI en YAML', 'text/yaml', 'string'],
    ] as const) {
      document.paths[path] = {
        get: { summary, tags: ['docs'], responses: { 200: { description: summary, content: { [mediaType]: { schema: { type } } } } } },
      };
    }
    return document;
  }, {
    swaggerOptions: { persistAuthorization: false },
  });
}
