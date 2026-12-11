import { IsAlphanumeric, IsEmail, IsEmpty, IsNotEmpty, IsString, IsStrongPassword } from "class-validator";

export class LoginDto{
   
    @IsEmail()
    email: string;
    @IsNotEmpty()
    password: string;
}