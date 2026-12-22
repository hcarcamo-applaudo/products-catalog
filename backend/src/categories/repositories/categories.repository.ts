import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Category, SubCategory } from '../../catalog/entities/catalog.entities.js';

@Injectable()
export class CategoriesRepository {
  constructor(private readonly db: DataSource) {}

  list(): Promise<Pick<Category, 'code'>[]> {
    return this.db.getRepository(Category).find({ select: { code: true }, order: { code: 'ASC' } });
  }

  listSubcategories(categoryCode: string): Promise<Pick<SubCategory, 'code'>[]> {
    return this.db.getRepository(SubCategory).find({
      select: { code: true }, where: { categoryCode }, order: { code: 'ASC' },
    });
  }
}
