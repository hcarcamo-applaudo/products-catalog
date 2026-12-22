import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import type { Product } from '../../catalog/entities/catalog.entities.js';
import { defaultProductPageSize, pgMaxBigint } from '../constants/products.constants.js';
import type { ProductInputDto } from '../dtos/product-input.dto.js';
import type { ProductListQueryDto } from '../dtos/product-list-query.dto.js';
import type { ProductPageDto } from '../dtos/product-page.dto.js';
import type { ProductDto } from '../dtos/product.dto.js';
import { ProductsRepository } from '../repositories/products.repository.js';

function validId(id: string) {
  if (id !== id.trim() || (id.length === pgMaxBigint.length && id > pgMaxBigint)) {
    throw new BadRequestException('Identificador de producto inválido');
  }
  return id;
}

function serializedDate(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function toDto(product: Omit<Product, 'subcategory'>): ProductDto {
  const { id, upcDescription, upcCode, categoryCode, subCategoryCode, dateAdded, updatedDate, addedBy, modifiedBy } = product;
  return {
    id, upcDescription, upcCode, categoryCode, subCategoryCode, addedBy, modifiedBy,
    dateAdded: serializedDate(dateAdded), updatedDate: updatedDate ? serializedDate(updatedDate) : null,
  };
}

function requiredProduct(product: Omit<Product, 'subcategory'> | undefined): ProductDto {
  if (!product) throw new NotFoundException('Producto no encontrado');
  return toDto(product);
}

async function withCatalogConstraints<T>(operation: Promise<T>): Promise<T> {
  try {
    return await operation;
  } catch (error) {
    if (error instanceof QueryFailedError) {
      const { code, constraint } = error.driverError;
      if (code === '23505' && constraint === 'uq_products_upc') throw new ConflictException('El UPC ya existe');
      if (code === '23503' && constraint === 'fk_products_subcategory') {
        throw new BadRequestException('La subcategoría no pertenece a la categoría seleccionada');
      }
    }
    throw error;
  }
}

@Injectable()
export class ProductsService {
  constructor(private readonly products: ProductsRepository) {}

  async list({ page = 1, pageSize = defaultProductPageSize, upcCode }: ProductListQueryDto): Promise<ProductPageDto> {
    const { items, total } = await this.products.list((page - 1) * pageSize, pageSize, upcCode);
    return { items: items.map(toDto), total, page, pageSize };
  }

  async find(id: string) {
    return requiredProduct(await this.products.find(validId(id)));
  }

  async create(input: ProductInputDto, username: string) {
    return toDto(await withCatalogConstraints(this.products.create(input, username)));
  }

  async update(id: string, input: ProductInputDto, username: string) {
    return requiredProduct(await withCatalogConstraints(this.products.update(validId(id), input, username)));
  }

  async remove(id: string) {
    if (!(await this.products.remove(validId(id)))) throw new NotFoundException('Producto no encontrado');
  }
}
