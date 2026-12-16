import { ApiProperty } from '@nestjs/swagger';
import { IsAlpha, isAlpha, IsNotEmpty, IsString, IsStrongPassword, MaxLength } from 'class-validator';

export class CompleteRegistrationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  @ApiProperty({ example: '<raw-registration-token>' })
  token: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @IsAlpha()
  @ApiProperty({ example: 'John Doe' })
  name: string;

  @IsStrongPassword({
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 1,
  })
  @ApiProperty({ example: 'StrongPass1!', minLength: 8 })
  password: string;
}
