import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { passwordMaxLength, usernameMaxLength } from '../../accounts/constants/account.constants.js';

@Exclude()
export class LoginDto {
  @Expose()
  @ApiProperty({ format: 'email', maxLength: usernameMaxLength })
  @IsEmail()
  @MaxLength(usernameMaxLength)
  username!: string;

  @Expose()
  @ApiProperty({ format: 'password', minLength: 1, maxLength: passwordMaxLength })
  @IsString()
  @Length(1, passwordMaxLength)
  password!: string;
}
