import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { IsString, Length, Matches } from 'class-validator';

@Exclude()
export class RefreshDto {
  @Expose()
  @ApiProperty({ format: 'password', minLength: 43, maxLength: 43 })
  @IsString()
  @Length(43, 43)
  @Matches(/^[A-Za-z0-9_-]+$/)
  refreshToken!: string;
}
