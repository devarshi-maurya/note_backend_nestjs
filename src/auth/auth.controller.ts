import { Body, Controller, Get, Post } from '@nestjs/common';
import { RegiserDto } from './dto/register.dto.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';

@Controller('api')
export class AuthController {
    constructor(private readonly authService: AuthService) {
        this.authService = authService;
    }

    @Post('register')
    //creating method
    register(@Body() registerDto: RegiserDto) {
        //bad practice to create instance of service class in controller class.
        // const authService = new AuthService();
        // return authService.register();
        return this.authService.register(registerDto);
    }
    
    @Post('login')
    login(@Body() loginDto: LoginDto) {
        return this.authService.login(loginDto);
    }
}
