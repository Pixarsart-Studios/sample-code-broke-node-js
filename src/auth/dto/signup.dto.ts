import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { UserRole } from '../enums/user-role.enum';

export class SignupDto {
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  googleIdToken?: string;

  @ValidateIf((dto: SignupDto) => !dto.googleIdToken)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName?: string;

  @ValidateIf((dto: SignupDto) => !dto.googleIdToken)
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(160)
  email?: string;

  @ValidateIf((dto: SignupDto) => !dto.googleIdToken)
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(120)
  password?: string;
}
