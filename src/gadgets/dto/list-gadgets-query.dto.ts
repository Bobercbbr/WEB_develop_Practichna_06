import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class ListGadgetsQueryDto {
  @IsOptional()
  @IsString({ message: 'search має бути рядком' })
  @MaxLength(100, { message: 'search не може бути довшим за 100 символів' })
  readonly search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit має бути цілим числом' })
  @Min(1, { message: 'limit не може бути менше 1' })
  @Max(100, { message: 'limit не може бути більше 100' })
  readonly limit?: number;
}
