import { Injectable } from '@nestjs/common';
import type { CatalogCodeDto } from '../dtos/catalog-code.dto.js';
import { CategoriesRepository } from '../repositories/categories.repository.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly categories: CategoriesRepository) {}

  async list(): Promise<CatalogCodeDto[]> {
    return (await this.categories.list()).map(({ code }) => ({ code }));
  }

  async listSubcategories(categoryCode: string): Promise<CatalogCodeDto[]> {
    return (await this.categories.listSubcategories(categoryCode)).map(({ code }) => ({ code }));
  }
}
