import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches, NotContains } from 'class-validator';

export class ProductInputDto {
  @ApiProperty()
  @IsString()
  @Matches(/\S/)
  @NotContains('\0')
  upcDescription!: string;

  @ApiProperty({ example: '012345678901' })
  @IsString()
  @Length(12, 12)
  @Matches(/^[0-9]{12}$/)
  upcCode!: string;

  @ApiProperty()
  @IsString()
  @Matches(/\S/)
  @NotContains('\0')
  categoryCode!: string;

  @ApiProperty()
  @IsString()
  @Matches(/\S/)
  @NotContains('\0')
  subCategoryCode!: string;
}

export class ProductParamsDto {
  @Matches(/^[1-9][0-9]{0,18}$/)
  id!: string;
}

export class CategoryParamsDto {
  @Matches(/\S/)
  @NotContains('\0')
  categoryCode!: string;
}

export class ProductDto extends ProductInputDto {
  @ApiProperty({ example: '9007199254740993' })
  id!: string;

  @ApiProperty({ format: 'date-time' })
  dateAdded!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  updatedDate!: string | null;

  @ApiProperty()
  addedBy!: string;

  @ApiProperty({ type: String, nullable: true })
  modifiedBy!: string | null;
}

export class CatalogCodeDto {
  @ApiProperty()
  code!: string;
}
