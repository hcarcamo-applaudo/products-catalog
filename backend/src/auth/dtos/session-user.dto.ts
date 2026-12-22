import { ApiProperty } from '@nestjs/swagger';

export class SessionUserDto {
  @ApiProperty()
  username!: string;

  @ApiProperty({ enum: ['admin', 'manager'] })
  role!: string;
}
