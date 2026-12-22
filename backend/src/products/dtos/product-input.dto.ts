import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { IsString, Length, Matches, MaxLength, NotContains } from 'class-validator';
import { catalogFieldLengths } from '../../catalog/constants/catalog.constants.js';

@Exclude()
export class ProductInputDto {
  @Expose()
  @ApiProperty({ maxLength: catalogFieldLengths.upcDescription })
  @IsString()
  @Matches(/\S/)
  @NotContains('\0')
  @MaxLength(catalogFieldLengths.upcDescription)
  upcDescription!: string;

  @Expose()
  @ApiProperty({ example: '012345678901', minLength: 12, maxLength: 12 })
  @IsString()
  @Length(12, 12)
  @Matches(/^[0-9]{12}$/)
  upcCode!: string;

  @Expose()
  @ApiProperty({ maxLength: catalogFieldLengths.categoryCode })
  @IsString()
  @Matches(/\S/)
  @NotContains('\0')
  @MaxLength(catalogFieldLengths.categoryCode)
  categoryCode!: string;

  @Expose()
  @ApiProperty({ maxLength: catalogFieldLengths.subCategoryCode })
  @IsString()
  @Matches(/\S/)
  @NotContains('\0')
  @MaxLength(catalogFieldLengths.subCategoryCode)
  subCategoryCode!: string;
}
