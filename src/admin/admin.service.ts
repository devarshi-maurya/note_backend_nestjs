import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AdminService {
    constructor(private readonly prismaService: PrismaService) { }

    async getUsers() {
        const [users, totalUsers] = await Promise.all([
            this.prismaService.user.findMany({
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    createdAt: true,
                    _count: {
                    select: {
                        notes: true,
                    },
                },
                },
                orderBy: {
                    createdAt: 'desc',
                },
            }),

            this.prismaService.user.count(),
        ]);

        return {
            totalUsers,
            users,
        };
    }


}
