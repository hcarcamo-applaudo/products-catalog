import { Matches, NotContains } from 'class-validator';

export class CategoryParamsDto {
  @Matches(/\S/)
  @NotContains('\0')
  categoryCode!: string;
}
