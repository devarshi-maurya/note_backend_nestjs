
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(private configService: ConfigService) {
    const adapter = new PrismaPg({
      connectionString:
        configService.getOrThrow<string>('DATABASE_URL'),
    });

    super({ adapter });
  }

  // Called automatically when NestJS starts
  async onModuleInit() {
    await this.$connect();
    console.log('PostgreSQL connected successfully!');
  }

  // Called automatically when NestJS shuts down
  async onModuleDestroy() {
    await this.$disconnect();
    console.log('PostgreSQL disconnected!');
  }
}
