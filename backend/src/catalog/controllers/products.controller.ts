import { CurrentUser } from '@nestjs/authentication';
import { Body, Controller, Delete, Get, Header, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { RequireRoles } from '../../auth/guards/roles.guard.js';
import type { SessionUser } from '../../auth/repositories/session.repository.js';
import { ApiErrorResponse, ApiRoleError, ApiSessionError, ApiUnexpectedError } from '../../common/decorators/api-error-response.decorator.js';
import { CatalogCodeDto } from '../dtos/catalog-code.dto.js';
import { CategoryParamsDto } from '../dtos/category-params.dto.js';
import { ProductInputDto } from '../dtos/product-input.dto.js';
import { ProductParamsDto } from '../dtos/product-params.dto.js';
import { ProductDto } from '../dtos/product.dto.js';
import { ProductsService } from '../services/products.service.js';
import { ROLES } from '../../auth/constants/role.constants.js';

const invalidProductId = { identificadorInvalido: { message: 'Identificador de producto inválido', error: 'Bad Request' } };
const invalidProductInput = {
  upcInvalido: { message: ['upcCode must match /^[0-9]{12}$/ regular expression'], error: 'Bad Request' },
  clasificacionInvalida: { message: 'La subcategoría no pertenece a la categoría seleccionada', error: 'Bad Request' },
};
const ApiProductIdError = () => ApiErrorResponse(400, 'El identificador de producto no es válido.', invalidProductId);
const ApiProductNotFound = () => ApiErrorResponse(404, 'No existe un producto con ese identificador.', {
  productoNoEncontrado: { message: 'Producto no encontrado', error: 'Not Found' },
  recursoNoEncontrado: { message: 'Recurso no encontrado', error: 'Not Found' },
});
const ApiDuplicateUpc = () => ApiErrorResponse(409, 'El UPC ya está asignado a otro producto.', {
  upcDuplicado: { message: 'El UPC ya existe', error: 'Conflict' },
});

@ApiTags('products')
@ApiBearerAuth()
@ApiSessionError()
@ApiRoleError()
@ApiUnexpectedError()
@RequireRoles(ROLES.ADMIN, ROLES.MANAGER)
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) { }

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Listar los productos del catálogo' })
  @ApiOkResponse({ type: [ProductDto], description: 'Productos ordenados por identificador.' })
  list() {
    return this.products.list();
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Consultar un producto y su auditoría' })
  @ApiParam({ name: 'id', type: String, description: 'Identificador decimal positivo de PostgreSQL bigint.' })
  @ApiOkResponse({ type: ProductDto, description: 'Producto encontrado.' })
  @ApiProductIdError()
  @ApiProductNotFound()
  find(@Param() { id }: ProductParamsDto) {
    return this.products.find(id);
  }

  @Post()
  @RequireRoles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Crear un producto', description: 'Requiere el rol admin.' })
  @ApiCreatedResponse({ type: ProductDto, description: 'Producto creado con su auditoría inicial.' })
  @ApiErrorResponse(400, 'Los datos del producto o su clasificación no son válidos.', invalidProductInput)
  @ApiDuplicateUpc()
  create(@Body() input: ProductInputDto, @CurrentUser() user: SessionUser) {
    return this.products.create(input, user.username);
  }

  @Put(':id')
  @RequireRoles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Actualizar todos los campos editables de un producto', description: 'Requiere el rol admin.' })
  @ApiParam({ name: 'id', type: String, description: 'Identificador decimal positivo de PostgreSQL bigint.' })
  @ApiOkResponse({ type: ProductDto, description: 'Producto actualizado con su auditoría.' })
  @ApiErrorResponse(400, 'El identificador, los datos del producto o su clasificación no son válidos.', {
    ...invalidProductId, ...invalidProductInput,
  })
  @ApiDuplicateUpc()
  @ApiProductNotFound()
  update(@Param() { id }: ProductParamsDto, @Body() input: ProductInputDto, @CurrentUser() user: SessionUser) {
    return this.products.update(id, input, user.username);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequireRoles(ROLES.ADMIN)
  @ApiOperation({ summary: 'Eliminar un producto', description: 'Requiere el rol admin.' })
  @ApiParam({ name: 'id', type: String, description: 'Identificador decimal positivo de PostgreSQL bigint.' })
  @ApiNoContentResponse({ description: 'Producto eliminado.' })
  @ApiProductIdError()
  @ApiProductNotFound()
  remove(@Param() { id }: ProductParamsDto) {
    return this.products.remove(id);
  }
}

@ApiTags('categories')
@ApiBearerAuth()
@ApiSessionError()
@ApiRoleError()
@ApiUnexpectedError()
@RequireRoles(ROLES.ADMIN, ROLES.MANAGER)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly products: ProductsService) { }

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Listar los códigos de categoría' })
  @ApiOkResponse({ type: [CatalogCodeDto], description: 'Categorías ordenadas por código.' })
  list() {
    return this.products.categories();
  }

  @Get(':categoryCode/subcategories')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Listar los códigos de subcategoría para una categoría' })
  @ApiParam({ name: 'categoryCode', type: String, description: 'Código de la categoría.' })
  @ApiOkResponse({ type: [CatalogCodeDto], description: 'Subcategorías ordenadas por código o un listado vacío.' })
  @ApiErrorResponse(400, 'El código de categoría no es válido.', {
    categoriaInvalida: { message: ['categoryCode must match /\\S/ regular expression'], error: 'Bad Request' },
  })
  listSubcategories(@Param() { categoryCode }: CategoryParamsDto) {
    return this.products.subcategories(categoryCode);
  }
}
