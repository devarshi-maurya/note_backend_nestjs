import { IsEmail, IsNotEmpty, IsString, MaxLength } from "class-validator";
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto{
   
    @IsString()
    @IsEmail()
    @MaxLength(254)
    @ApiProperty({ example: 'john@example.com' })
    email: string;
    @IsString()
    @IsNotEmpty()
    @ApiProperty({ example: 'StrongPass1!' })
    password: string;
}