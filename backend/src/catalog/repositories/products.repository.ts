import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { ProductInputDto } from '../dtos/product-input.dto.js';
import { Category, Product, SubCategory } from '../entities/catalog.entities.js';

const projection = `
  product_id AS id, upc_code AS "upcCode", upc_description AS "upcDescription",
  category_code AS "categoryCode", sub_category_code AS "subCategoryCode",
  created_date AS "dateAdded", modified_date AS "updatedDate",
  created_by AS "addedBy", modified_by AS "modifiedBy"
`;
type ProductRecord = Omit<Product, 'subcategory'>;

@Injectable()
export class ProductsRepository {
  constructor(private readonly db: DataSource) {}

  list(): Promise<ProductRecord[]> {
    return this.db.query(`SELECT ${projection} FROM products ORDER BY product_id`);
  }

  async find(id: string): Promise<ProductRecord | undefined> {
    const [row] = await this.db.query<ProductRecord[]>(`SELECT ${projection} FROM products WHERE product_id = $1`, [id]);
    return row;
  }

  async create(input: ProductInputDto, username: string): Promise<ProductRecord> {
    const [row] = await this.db.query<ProductRecord[]>(`
      INSERT INTO products (upc_description, upc_code, category_code, sub_category_code, created_by)
      VALUES ($1, $2, $3, $4, $5) RETURNING ${projection}
    `, [input.upcDescription, input.upcCode, input.categoryCode, input.subCategoryCode, username]);
    return row;
  }

  async update(id: string, input: ProductInputDto, username: string): Promise<ProductRecord | undefined> {
    const [rows] = await this.db.query<[ProductRecord[], number]>(`
      UPDATE products SET upc_description = $2, upc_code = $3, category_code = $4, sub_category_code = $5,
        modified_by = $6, modified_date = CURRENT_TIMESTAMP
      WHERE product_id = $1 RETURNING ${projection}
    `, [id, input.upcDescription, input.upcCode, input.categoryCode, input.subCategoryCode, username]);
    return rows[0];
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.db.getRepository(Product).delete({ id });
    return result.affected === 1;
  }

  categories(): Promise<Pick<Category, 'code'>[]> {
    return this.db.getRepository(Category).find({ select: { code: true }, order: { code: 'ASC' } });
  }

  subcategories(categoryCode: string): Promise<Pick<SubCategory, 'code'>[]> {
    return this.db.getRepository(SubCategory).find({
      select: { code: true }, where: { categoryCode }, order: { code: 'ASC' },
    });
  }
}
