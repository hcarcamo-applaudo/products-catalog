import {
  Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany,
  PrimaryColumn, PrimaryGeneratedColumn, Unique,
} from 'typeorm';
import type { Relation } from 'typeorm';

@Entity('categories')
export class Category {
  @PrimaryColumn('text')
  code!: string;

  @OneToMany(() => SubCategory, (subcategory) => subcategory.category)
  subcategories!: Relation<SubCategory[]>;
}

@Entity('sub_categories')
export class SubCategory {
  @PrimaryColumn('text', { name: 'category_code' })
  categoryCode!: string;

  @PrimaryColumn('text')
  code!: string;

  @ManyToOne(() => Category, (category) => category.subcategories, { nullable: false })
  @JoinColumn({ name: 'category_code', foreignKeyConstraintName: 'fk_sub_categories_category' })
  category!: Relation<Category>;

  @OneToMany(() => Product, (product) => product.subcategory)
  products!: Relation<Product[]>;
}

@Entity('products')
@Check('ck_products_upc_format', "upc_code ~ '^[0-9]{12}$'")
@Unique('uq_products_upc', ['upcCode'])
@Index('idx_products_subcategory', ['categoryCode', 'subCategoryCode'])
export class Product {
  @PrimaryGeneratedColumn('identity', { type: 'bigint', name: 'product_id' })
  id!: string;

  @Column('text', { name: 'upc_code' })
  upcCode!: string;

  @Column('text', { name: 'upc_description' })
  upcDescription!: string;

  @Column('text', { name: 'category_code' })
  categoryCode!: string;

  @Column('text', { name: 'sub_category_code' })
  subCategoryCode!: string;

  @ManyToOne(() => SubCategory, (subcategory) => subcategory.products, { nullable: false })
  @JoinColumn([
    { name: 'category_code', referencedColumnName: 'categoryCode', foreignKeyConstraintName: 'fk_products_subcategory' },
    { name: 'sub_category_code', referencedColumnName: 'code' },
  ])
  subcategory!: Relation<SubCategory>;

  @Column('timestamptz', { name: 'created_date', default: () => 'CURRENT_TIMESTAMP' })
  dateAdded!: Date;

  @Column('timestamptz', { name: 'modified_date', nullable: true })
  updatedDate!: Date | null;

  @Column('text', { name: 'created_by' })
  addedBy!: string;

  @Column('text', { name: 'modified_by', nullable: true })
  modifiedBy!: string | null;
}
