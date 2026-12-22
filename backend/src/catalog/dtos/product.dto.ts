import { ApiProperty } from '@nestjs/swagger';
import { ProductInputDto } from './product-input.dto.js';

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
