import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { AppEnvironment } from './config/environment.config.js';
import { configureHttp } from './config/http/http.config.js';

const app = await NestFactory.create(AppModule);
const { PORT, BIND_HOST } = app.get(AppEnvironment);
configureHttp(app);
app.enableShutdownHooks();
await app.listen(PORT, BIND_HOST);
