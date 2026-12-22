import { Controller, Get, Header, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ROLES } from '../../auth/constants/role.constants.js';
import { RequireRoles } from '../../auth/guards/roles.guard.js';
import { catalogFieldLengths } from '../../catalog/constants/catalog.constants.js';
import { ApiErrorResponse, ApiRoleError, ApiSessionError, ApiUnexpectedError } from '../../common/decorators/api-error-response.decorator.js';
import { CatalogCodeDto } from '../dtos/catalog-code.dto.js';
import { CategoryParamsDto } from '../dtos/category-params.dto.js';
import { CategoriesService } from '../services/categories.service.js';

@ApiTags('categories')
@ApiBearerAuth()
@ApiSessionError()
@ApiRoleError()
@ApiUnexpectedError()
@RequireRoles(ROLES.ADMIN, ROLES.MANAGER)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Listar los códigos de categoría' })
  @ApiOkResponse({ type: [CatalogCodeDto], description: 'Categorías ordenadas por código.' })
  list() {
    return this.categories.list();
  }

  @Get(':categoryCode/subcategories')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Listar los códigos de subcategoría para una categoría' })
  @ApiParam({
    name: 'categoryCode', schema: { type: 'string', maxLength: catalogFieldLengths.categoryCode },
    description: 'Código de la categoría.',
  })
  @ApiOkResponse({ type: [CatalogCodeDto], description: 'Subcategorías ordenadas por código o un listado vacío.' })
  @ApiErrorResponse(400, 'El código de categoría no es válido.', {
    categoriaInvalida: { message: ['categoryCode must match /\\S/ regular expression'], error: 'Bad Request' },
  })
  listSubcategories(@Param() { categoryCode }: CategoryParamsDto) {
    return this.categories.listSubcategories(categoryCode);
  }
}
