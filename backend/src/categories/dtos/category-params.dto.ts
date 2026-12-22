import { Exclude, Expose } from 'class-transformer';
import { Matches, NotContains } from 'class-validator';

@Exclude()
export class CategoryParamsDto {
  @Expose()
  @Matches(/\S/)
  @NotContains('\0')
  categoryCode!: string;
}
