import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthService } from './auth/auth.service.js';
import { AuthModule } from './auth/auth.module.js';
import { UserModule } from './user/user.module.js';
import { PrismaService } from './prisma/prisma.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ConfigModule } from '@nestjs/config';
import { NoteModule } from './note/note.module.js';
import { AdminModule } from './admin/admin.module.js';
@Module({
  imports: [AuthModule, UserModule, PrismaModule ,
     ConfigModule.forRoot({
      isGlobal: true,
    }),
     NoteModule,
     AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService, AuthService, PrismaService],
})
export class AppModule {}
