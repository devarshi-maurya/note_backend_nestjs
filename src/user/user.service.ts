import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
@Injectable()
export class UserService {

    constructor(private readonly prismaService: PrismaService
    ) {}
    async getUserByemail(email: string) {
        //logic db business
        const user = await this.prismaService.user.findFirst({ where: { email } });
        return user;
    }

}
