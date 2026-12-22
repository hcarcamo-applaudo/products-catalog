import { Matches } from 'class-validator';

export class ProductParamsDto {
  @Matches(/^[1-9][0-9]{0,18}$/)
  id!: string;
}
