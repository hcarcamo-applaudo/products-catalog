import { Exclude, Expose } from 'class-transformer';
import { Matches, MaxLength, NotContains } from 'class-validator';
import { catalogFieldLengths } from '../../catalog/constants/catalog.constants.js';

@Exclude()
export class CategoryParamsDto {
  @Expose()
  @Matches(/\S/)
  @NotContains('\0')
  @MaxLength(catalogFieldLengths.categoryCode)
  categoryCode!: string;
}
