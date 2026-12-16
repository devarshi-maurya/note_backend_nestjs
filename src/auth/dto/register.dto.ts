import { IsEmail, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @IsString()
  @IsEmail()
  @MaxLength(254)
  @ApiProperty({ example: 'john@example.com' })
  email: string;
}