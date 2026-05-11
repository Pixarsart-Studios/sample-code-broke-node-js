import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class LoginDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  googleIdToken?: string;

  @ValidateIf((dto: LoginDto) => !dto.googleIdToken)
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(160)
  email?: string;

  @ValidateIf((dto: LoginDto) => !dto.googleIdToken)
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(120)
  password?: string;
}
