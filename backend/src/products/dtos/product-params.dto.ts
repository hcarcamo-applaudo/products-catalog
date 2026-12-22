import { Exclude, Expose } from 'class-transformer';
import { Matches } from 'class-validator';

@Exclude()
export class ProductParamsDto {
  @Expose()
  @Matches(/^[1-9][0-9]{0,18}$/)
  id!: string;
}
