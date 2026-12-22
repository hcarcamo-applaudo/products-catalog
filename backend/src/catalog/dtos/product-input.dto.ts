import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { IsString, Length, Matches, NotContains } from 'class-validator';

@Exclude()
export class ProductInputDto {
  @Expose()
  @ApiProperty()
  @IsString()
  @Matches(/\S/)
  @NotContains('\0')
  upcDescription!: string;

  @Expose()
  @ApiProperty({ example: '012345678901' })
  @IsString()
  @Length(12, 12)
  @Matches(/^[0-9]{12}$/)
  upcCode!: string;

  @Expose()
  @ApiProperty()
  @IsString()
  @Matches(/\S/)
  @NotContains('\0')
  categoryCode!: string;

  @Expose()
  @ApiProperty()
  @IsString()
  @Matches(/\S/)
  @NotContains('\0')
  subCategoryCode!: string;
}
