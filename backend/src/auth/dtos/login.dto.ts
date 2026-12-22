import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { IsEmail, IsString, Length } from 'class-validator';

@Exclude()
export class LoginDto {
  @Expose()
  @ApiProperty()
  @IsEmail()
  @Length(1, 254)
  username!: string;

  @Expose()
  @ApiProperty({ format: 'password' })
  @IsString()
  @Length(1, 128)
  password!: string;
}
