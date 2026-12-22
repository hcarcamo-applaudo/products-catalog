import { ApiProperty } from '@nestjs/swagger';

export class CatalogCodeDto {
  @ApiProperty()
  code!: string;
}
