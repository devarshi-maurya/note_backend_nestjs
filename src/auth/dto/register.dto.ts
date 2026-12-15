import { IsAlphanumeric, IsEmail, IsEmpty, IsNotEmpty, IsString, IsStrongPassword } from "class-validator";
import { ApiProperty } from '@nestjs/swagger';

export class RegiserDto{
    @IsNotEmpty()
    @IsString()
    @ApiProperty({ example: 'John Doe' })
    name: string;
    @IsEmail()
    @ApiProperty({ example: 'john@example.com' })
    email: string;
    @IsStrongPassword({minLength: 8, minLowercase: 1, minUppercase: 1, minNumbers: 1, minSymbols: 1})
    @ApiProperty({ example: 'StrongPass1!', minLength: 8 })
    password: string;
}