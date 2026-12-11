import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegiserDto } from '../auth/dto/register.dto.js';
@Injectable()
export class UserService {

    constructor(private readonly prismaService: PrismaService
    ) {}
    async getUserByemail(email: string) {
        //logic db business
        const user = await this.prismaService.user.findFirst({ where: { email } });
        return user;
    }

    async createUser(registerDto: RegiserDto) {
        const user = await this.prismaService.user.create({ data: registerDto });
        return user;
    }
}
