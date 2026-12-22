import { ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose, Transform } from 'class-transformer';
import type { TransformFnParams } from 'class-transformer';
import { IsInt, Length, Matches, Max, Min, ValidateIf } from 'class-validator';
import { defaultProductPageSize, maxProductPage, maxProductPageSize } from '../constants/products.constants.js';

function queryInteger({ value }: TransformFnParams): number | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'string' && /^[0-9]+$/.test(value) ? Number(value) : NaN;
}

@Exclude()
export class ProductListQueryDto {
  @Expose()
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: maxProductPage, default: 1 })
  @Transform(queryInteger)
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(maxProductPage)
  page?: number;

  @Expose()
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: maxProductPageSize, default: defaultProductPageSize })
  @Transform(queryInteger)
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(maxProductPageSize)
  pageSize?: number;

  @Expose()
  @ApiPropertyOptional({ description: 'Filtra por UPC exacto.', minLength: 12, maxLength: 12 })
  @ValidateIf((_, value) => value !== undefined)
  @Length(12, 12)
  @Matches(/^[0-9]{12}$/)
  upcCode?: string;
}
