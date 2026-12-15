import { IsAlphanumeric, IsEmail, IsEmpty, IsNotEmpty, IsString, IsStrongPassword } from "class-validator";
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto{
   
    @IsEmail()
    @ApiProperty({ example: 'john@example.com' })
    email: string;
    @IsNotEmpty()
    @ApiProperty({ example: 'StrongPass1!' })
    password: string;
}