import { Body, Controller, Post } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { CompleteRegistrationDto } from './dto/complete-registration.dto.js';
import { ResendRegistrationLinkDto } from './dto/resend-registration-link.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('Authentication')
@Controller('api')
export class AuthController {
    constructor(private readonly authService: AuthService) {
        this.authService = authService;
    }

    @Post('register')
    @ApiOperation({ summary: 'Start email-first registration' })
    @ApiResponse({ status: 201, description: 'Registration link request accepted' })
    @ApiResponse({ status: 429, description: 'Email request rate limit exceeded' })
    //creating method
    register(@Body() registerDto: RegisterDto) {
        //bad practice to create instance of service class in controller class.
        // const authService = new AuthService();
        // return authService.register();
        return this.authService.register(registerDto);
    }

    @Post('complete-registration')
    @ApiOperation({ summary: 'Complete registration with an email link token' })
    @ApiResponse({ status: 201, description: 'Registration completed' })
    @ApiResponse({ status: 400, description: 'Invalid or expired token' })
    @ApiResponse({ status: 409, description: 'Email already registered' })
    completeRegistration(@Body() dto: CompleteRegistrationDto) {
        return this.authService.completeRegistration(dto);
    }

    @Post('resend-registration-link')
    @ApiOperation({ summary: 'Resend or rotate a pending registration link' })
    @ApiResponse({ status: 201, description: 'Resend request accepted' })
    @ApiResponse({ status: 429, description: 'Email request rate limit exceeded' })
    resendRegistrationLink(@Body() dto: ResendRegistrationLinkDto) {
        return this.authService.resendRegistrationLink(dto);
    }

    @Post('forgot-password')
    @ApiOperation({ summary: 'Request a password-reset email' })
    @ApiResponse({ status: 201, description: 'Reset request accepted' })
    @ApiResponse({ status: 429, description: 'Email request rate limit exceeded' })
    forgotPassword(@Body() dto: ForgotPasswordDto) {
        return this.authService.forgotPassword(dto);
    }

    @Post('reset-password')
    @ApiOperation({ summary: 'Reset a password with an email link token' })
    @ApiResponse({ status: 201, description: 'Password reset completed' })
    @ApiResponse({ status: 400, description: 'Invalid or expired token' })
    resetPassword(@Body() dto: ResetPasswordDto) {
        return this.authService.resetPassword(dto);
    }
    
    @Post('login')
    login(@Body() loginDto: LoginDto) {
        return this.authService.login(loginDto);
    }
}
