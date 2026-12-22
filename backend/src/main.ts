import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { readEnvironment } from './database/database.config.js';
import { configureHttp } from './config/http/http.config.js';

const { PORT } = readEnvironment(process.env);
const app = await NestFactory.create(AppModule);
configureHttp(app);
app.enableShutdownHooks();
await app.listen(PORT, process.env.BIND_HOST ?? '127.0.0.1');
