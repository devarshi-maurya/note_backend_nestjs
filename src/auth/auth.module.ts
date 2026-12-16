import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UserModule } from '../user/user.module.js';
import { jwtConstants } from './constants.js';
import { MailModule } from '../mail/mail.module.js';
@Module({
  imports: [UserModule, MailModule,
    JwtModule.register({
      global: true,
      secret: jwtConstants.secret,
      signOptions: { expiresIn: '1h' },
    })
  ],
  controllers: [AuthController],
    providers: [AuthService],  
})
export class AuthModule {}
