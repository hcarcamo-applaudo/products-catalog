import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { ProductsModule } from './catalog/products.module.js';
import { DatabaseModule } from './database/database.module.js';

@Module({ imports: [DatabaseModule, AuthModule, ProductsModule] })
export class AppModule {}
