import {
  Controller,
  Delete,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '../auth/auth.guard.js';
import { UserService } from './user.service.js';
import { profilePictureUploadOptions } from './profile-picture-upload.config.js';

@Controller('api/users/test-upload')
@ApiBearerAuth('JWT-auth')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor('file', profilePictureUploadOptions))
  uploadProfilePicture(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() request: { user: { sub: number } },
  ) {
    return this.userService.uploadProfilePicture(request.user.sub, file);
  }

  @Delete()
  @UseGuards(AuthGuard)
  deleteProfilePicture(@Req() request: { user: { sub: number } }) {
    return this.userService.deleteProfilePicture(request.user.sub);
  }
}
