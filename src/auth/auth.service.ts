import { Injectable, Logger } from '@nestjs/common';
import { ConflictException } from '@nestjs/common';
import { RegiserDto } from './dto/register.dto.js';
import { UserService } from '../user/user.service.js';
import bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';
@Injectable()
export class AuthService {
    constructor(private readonly userService: UserService , private readonly jwtService: JwtService) {}

    private readonly logger=new Logger(AuthService.name);

    async register(registerDto: RegiserDto) {
        //register Logic
        const user = await this.userService.getUserByemail(registerDto.email);
        if(user) {
            throw new ConflictException('User already exists');
        }

        const saltOrRounds = 10;
        const hashedPassword = await bcrypt.hash(registerDto.password, saltOrRounds);
        // Continue with user creation logic using hashedPassword
        console.log('User registered successfully with hashed password:', hashedPassword);
        // return user;

        const newUser = await this.userService.createUser({
            ...registerDto,
            password: hashedPassword,
        });

        const payload = {
            email: newUser.email,
            sub: newUser.id,
            role: newUser.role,
        };
        return {
            access_token: await this.jwtService.signAsync(payload),
        }
   
    }

    async login(loginDto: LoginDto) {
        const user = await this.userService.getUserByemail(loginDto.email);
        if(!user) {
            throw new ConflictException('Email or pwd does not exist');
        }

        const passwordMatches = await bcrypt.compare(
            loginDto.password,
            user.password,
        );
        if (!passwordMatches) {
            throw new ConflictException('Email or pwd does not exist');
        }
        
        const payload = {
            email: user.email,
            sub: user.id,
            role: user.role,
        };
        return {
            access_token: await this.jwtService.signAsync(payload),
        }
    }
}
