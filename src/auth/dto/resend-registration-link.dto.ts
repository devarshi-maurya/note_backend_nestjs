import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength } from 'class-validator';

export class ResendRegistrationLinkDto {
  @IsString()
  @IsEmail()
  @MaxLength(254)
  @ApiProperty({ example: 'john@example.com' })
  email: string;
}
