import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { unlink } from 'node:fs/promises';
import { basename, resolve, sep } from 'node:path';
import { PrismaService } from '../prisma/prisma.service.js';
import { profilePictureUploadDirectory } from './profile-picture-upload.config.js';

const profileSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  profilePictureUrl: true,
} as const;

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(private readonly prismaService: PrismaService) {}

  async getUserByemail(email: string) {
    return this.prismaService.user.findFirst({ where: { email } });
  }

  async uploadProfilePicture(
    userId: number,
    file: Express.Multer.File | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('Please upload an image');
    }

    const newImageUrl = `/uploads/profile-pictures/${file.filename}`;
    const existingUser = await this.prismaService.user
      .findUnique({
        where: { id: userId },
        select: { profilePictureUrl: true },
      })
      .catch(async (error: unknown) => {
        await this.deletePicture(newImageUrl);
        throw error;
      });

    if (!existingUser) {
      await this.deletePicture(newImageUrl);
      throw new NotFoundException('User not found');
    }

    const updatedUser = await this.prismaService.user
      .update({
        where: { id: userId },
        data: { profilePictureUrl: newImageUrl },
        select: profileSelect,
      })
      .catch(async (error: unknown) => {
        await this.deletePicture(newImageUrl);
        throw error;
      });

    if (
      existingUser.profilePictureUrl &&
      existingUser.profilePictureUrl !== newImageUrl
    ) {
      await this.deletePicture(existingUser.profilePictureUrl);
    }

    return updatedUser;
  }

  async deleteProfilePicture(userId: number) {
    const existingUser = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: { profilePictureUrl: true },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    if (!existingUser.profilePictureUrl) {
      return { message: 'No profile picture to delete' };
    }

    const updatedUser = await this.prismaService.user.update({
      where: { id: userId },
      data: { profilePictureUrl: null },
      select: profileSelect,
    });

    await this.deletePicture(existingUser.profilePictureUrl);
    return {
      message: 'Profile picture deleted successfully',
      user: updatedUser,
    };
  }

  private async deletePicture(imageUrl: string): Promise<void> {
    const imagePath = this.getSafeImagePath(imageUrl);
    if (!imagePath) {
      this.logger.warn('Skipped deleting an image outside the upload folder');
      return;
    }

    try {
      await unlink(imagePath);
    } catch (error) {
      this.logger.error(
        'Could not delete profile picture file',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private getSafeImagePath(imageUrl: string): string | null {
    try {
      const parsedUrl = new URL(imageUrl, 'http://localhost');
      const prefix = '/uploads/profile-pictures/';
      const filename = decodeURIComponent(parsedUrl.pathname).slice(
        prefix.length,
      );

      if (
        (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') ||
        !parsedUrl.pathname.startsWith(prefix) ||
        !filename ||
        basename(filename) !== filename
      ) {
        return null;
      }

      const directory = resolve(profilePictureUploadDirectory);
      const imagePath = resolve(directory, filename);
      return imagePath.startsWith(`${directory}${sep}`) ? imagePath : null;
    } catch {
      return null;
    }
  }
}
