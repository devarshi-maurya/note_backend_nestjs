import { Module } from '@nestjs/common';
import { UserService } from './user.service.js';

@Module({
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {

  getUserByemail(email: string) {
    //get user by email logic
    return { email: email, name: 'John Doe' };
  }
}
