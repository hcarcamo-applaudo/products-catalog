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
