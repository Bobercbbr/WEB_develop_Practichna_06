import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateGadgetDto {
  @IsOptional()
  @IsString({ message: 'title має бути рядком' })
  @IsNotEmpty({ message: 'title не може бути порожнім' })
  @MinLength(5, { message: 'title має містити щонайменше 5 символів' })
  @MaxLength(100, { message: 'title не може бути довшим за 100 символів' })
  readonly title?: string;

  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'price має бути числом із двома знаками після коми' },
  )
  @IsPositive({ message: 'price має бути додатним числом' })
  readonly price?: number;

  @IsOptional()
  @IsInt({ message: 'warrantyMonths має бути цілим числом' })
  @Min(1, { message: 'warrantyMonths не може бути менше 1' })
  @Max(60, { message: 'warrantyMonths не може бути більше 60' })
  readonly warrantyMonths?: number;

  @IsOptional()
  @IsString({ message: 'cpu має бути рядком' })
  @IsNotEmpty({ message: 'cpu не може бути порожнім' })
  @MinLength(2, { message: 'cpu має містити щонайменше 2 символи' })
  @MaxLength(100, { message: 'cpu не може бути довшим за 100 символів' })
  readonly cpu?: string;

  @IsOptional()
  @IsInt({ message: 'ramGb має бути цілим числом' })
  @Min(2, { message: 'ramGb не може бути менше 2' })
  @Max(256, { message: 'ramGb не може бути більше 256' })
  readonly ramGb?: number;
}
