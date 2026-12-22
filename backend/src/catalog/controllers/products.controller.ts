import { CurrentUser } from '@nestjs/authentication';
import { Body, Controller, Delete, Get, Header, HttpCode, Param, Post, Put } from '@nestjs/common';
import {
  ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse,
  ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiParam, ApiTags, ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RequireRoles } from '../../auth/guards/roles.guard.js';
import type { SessionUser } from '../../auth/repositories/session.repository.js';
import { CatalogCodeDto, CategoryParamsDto, ProductDto, ProductInputDto, ProductParamsDto } from '../dtos/product.dto.js';
import { ProductsService } from '../services/products.service.js';

@ApiTags('products')
@ApiBearerAuth()
@ApiUnauthorizedResponse()
@ApiForbiddenResponse()
@RequireRoles('admin', 'manager')
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [ProductDto] })
  list() {
    return this.products.list();
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: ProductDto })
  @ApiNotFoundResponse()
  find(@Param() { id }: ProductParamsDto) {
    return this.products.find(id);
  }

  @Post()
  @RequireRoles('admin')
  @ApiCreatedResponse({ type: ProductDto })
  @ApiBadRequestResponse()
  @ApiConflictResponse()
  create(@Body() input: ProductInputDto, @CurrentUser() user: SessionUser) {
    return this.products.create(input, user.username);
  }

  @Put(':id')
  @RequireRoles('admin')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: ProductDto })
  @ApiBadRequestResponse()
  @ApiConflictResponse()
  @ApiNotFoundResponse()
  update(@Param() { id }: ProductParamsDto, @Body() input: ProductInputDto, @CurrentUser() user: SessionUser) {
    return this.products.update(id, input, user.username);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequireRoles('admin')
  @ApiParam({ name: 'id', type: String })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param() { id }: ProductParamsDto) {
    return this.products.remove(id);
  }
}

@ApiTags('categories')
@ApiBearerAuth()
@ApiUnauthorizedResponse()
@ApiForbiddenResponse()
@RequireRoles('admin', 'manager')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [CatalogCodeDto] })
  list() {
    return this.products.categories();
  }

  @Get(':categoryCode/subcategories')
  @Header('Cache-Control', 'no-store')
  @ApiParam({ name: 'categoryCode', type: String })
  @ApiOkResponse({ type: [CatalogCodeDto] })
  listSubcategories(@Param() { categoryCode }: CategoryParamsDto) {
    return this.products.subcategories(categoryCode);
  }
}
