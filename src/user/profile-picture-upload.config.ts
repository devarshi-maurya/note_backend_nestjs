import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { join } from 'path';
import { diskStorage } from 'multer';
import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';

export const profilePictureUploadDirectory = join(
  process.cwd(),
  'uploads',
  'profile-pictures',
);

const allowedMimeTypes: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export const profilePictureUploadOptions: MulterOptions = {
  storage: diskStorage({
    destination: (req, file, callback) => {
      mkdirSync(profilePictureUploadDirectory, { recursive: true });
      callback(null, profilePictureUploadDirectory);
    },

    filename: (req, file, callback) => {
      const extension = allowedMimeTypes[file.mimetype];

      callback(null, `${randomUUID()}${extension}`);
    },
  }),

  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes[file.mimetype]) {
      return callback(
        new BadRequestException('Only JPEG, PNG and WebP images are allowed'),
        false,
      );
    }

    callback(null, true);
  },
};