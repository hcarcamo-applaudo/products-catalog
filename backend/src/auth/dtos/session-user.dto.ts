import { ApiProperty } from '@nestjs/swagger';
import { ROLES } from '../constants/role.constants.js';

export class SessionUserDto {
  @ApiProperty()
  username!: string;

  @ApiProperty({ enum: Object.values(ROLES) })
  role!: string;
}
