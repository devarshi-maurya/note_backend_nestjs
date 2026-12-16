import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserService } from '../user/user.service.js';
import bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { CompleteRegistrationDto } from './dto/complete-registration.dto.js';
import { ResendRegistrationLinkDto } from './dto/resend-registration-link.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { createRawToken, hashToken } from './token.util.js';

@Injectable()
export class AuthService {
  private readonly emailRequests = new Map<
    string,
    { lastRequestAt: number; timestamps: number[] }
  >();

  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly prismaService: PrismaService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private checkEmailRateLimit(email: string): void {
    const now = Date.now();
    const cooldownMs =
      this.getPositiveNumber('AUTH_EMAIL_COOLDOWN_SECONDS', 60) * 1000;
    const windowMs =
      this.getPositiveNumber('AUTH_EMAIL_RATE_WINDOW_MINUTES', 15) *
      60 *
      1000;
    const maxRequests = this.getPositiveNumber(
      'AUTH_EMAIL_MAX_REQUESTS_PER_WINDOW',
      3,
    );
    const state = this.emailRequests.get(email);

    if (state?.lastRequestAt && now - state.lastRequestAt < cooldownMs) {
      const remainingSeconds = Math.ceil(
        (cooldownMs - (now - state.lastRequestAt)) / 1000,
      );
      throw new HttpException(
        `Please wait ${remainingSeconds} second${remainingSeconds === 1 ? '' : 's'} before requesting another email.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const timestamps = (state?.timestamps ?? []).filter(
      (timestamp) => now - timestamp < windowMs,
    );
    if (timestamps.length >= maxRequests) {
      const retryAfterMs = windowMs - (now - timestamps[0]);
      const remainingSeconds = Math.ceil(retryAfterMs / 1000);
      throw new HttpException(
        `Too many email requests. Please try again in ${remainingSeconds} second${remainingSeconds === 1 ? '' : 's'}.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    timestamps.push(now);
    this.emailRequests.set(email, { lastRequestAt: now, timestamps });
  }

  private getRegistrationExpiry(): Date {
    const minutes = this.getPositiveNumber(
      'REGISTRATION_TOKEN_EXPIRY_MINUTES',
      15,
    );
    return new Date(Date.now() + minutes * 60 * 1000);
  }

  private getPasswordResetExpiry(): Date {
    const minutes = this.getPositiveNumber(
      'PASSWORD_RESET_TOKEN_EXPIRY_MINUTES',
      15,
    );
    return new Date(Date.now() + minutes * 60 * 1000);
  }

  private getPositiveNumber(key: string, fallback: number): number {
    const value = Number(this.configService.get<string>(key));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }

  async register(registerDto: RegisterDto) {
    const email = this.normalizeEmail(registerDto.email);
    const user = await this.userService.getUserByemail(email);
    if (user) {
      return {
        message:
          'If this email can be registered, a registration link will be sent.',
      };
    }

    this.checkEmailRateLimit(email);
    const rawToken = createRawToken();
    const tokenHash = hashToken(rawToken);

    await this.prismaService.pendingRegistration.upsert({
      where: { email },
      create: {
        email,
        tokenHash,
        expiresAt: this.getRegistrationExpiry(),
      },
      update: {
        tokenHash,
        expiresAt: this.getRegistrationExpiry(),
      },
    });

    try {
      await this.mailService.sendRegistrationEmail(email, rawToken);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      throw new ServiceUnavailableException(
        'The registration email could not be sent.',
      );
    }

    return {
      message:
        'If this email can be registered, a registration link will be sent.',
    };
  }

  async completeRegistration(dto: CompleteRegistrationDto) {
    const tokenHash = hashToken(dto.token);
    const now = new Date();
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('Name must not be empty.');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    try {
      await this.prismaService.$transaction(async (tx) => {
        const pending = await tx.pendingRegistration.findFirst({
          where: {
            tokenHash,
            expiresAt: { gt: now },
          },
        });
        if (!pending) {
          throw new BadRequestException(
            'Registration token is invalid or expired.',
          );
        }

        await tx.user.create({
          data: {
            name,
            email: pending.email,
            password: hashedPassword,
            emailVerifiedAt: now,
          },
        });

        const consumed = await tx.pendingRegistration.deleteMany({
          where: {
            id: pending.id,
            tokenHash,
            expiresAt: { gt: now },
          },
        });
        if (consumed.count !== 1) {
          throw new BadRequestException(
            'Registration token is invalid or expired.',
          );
        }
      });
    } catch (error: any) {
      if (
        error?.code === 'P2002' ||
        error?.meta?.target?.includes?.('email')
      ) {
        throw new ConflictException(
          'A user with this email is already registered.',
        );
      }
      throw error;
    }

    return {
      message: 'Registration completed successfully. Please log in.',
    };
  }

  async resendRegistrationLink(dto: ResendRegistrationLinkDto) {
    const email = this.normalizeEmail(dto.email);
    const user = await this.userService.getUserByemail(email);
    if (!user) {
      const pending = await this.prismaService.pendingRegistration.findUnique({
        where: { email },
      });
      if (pending) {
        this.checkEmailRateLimit(email);
        const rawToken = createRawToken();
        await this.prismaService.pendingRegistration.update({
          where: { email },
          data: {
            tokenHash: hashToken(rawToken),
            expiresAt: this.getRegistrationExpiry(),
          },
        });
        try {
          await this.mailService.sendRegistrationEmail(email, rawToken);
        } catch {
          throw new ServiceUnavailableException(
            'The registration email could not be sent.',
          );
        }
      }
    }

    return {
      message:
        'If a pending registration exists, a new link will be sent.',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = this.normalizeEmail(dto.email);
    const user = await this.userService.getUserByemail(email);

    if (user) {
      this.checkEmailRateLimit(email);
      const rawToken = createRawToken();
      await this.prismaService.passwordResetToken.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          tokenHash: hashToken(rawToken),
          expiresAt: this.getPasswordResetExpiry(),
        },
        update: {
          tokenHash: hashToken(rawToken),
          expiresAt: this.getPasswordResetExpiry(),
        },
      });

      try {
        await this.mailService.sendPasswordResetEmail(email, rawToken);
      } catch (error) {
        if (error instanceof ServiceUnavailableException) {
          throw error;
        }
        throw new ServiceUnavailableException(
          'The password-reset email could not be sent.',
        );
      }
    }

    return {
      message:
        'If an account exists with this email, a password-reset link will be sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = hashToken(dto.token);
    const now = new Date();
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    await this.prismaService.$transaction(async (tx) => {
      const resetToken = await tx.passwordResetToken.findFirst({
        where: {
          tokenHash,
          expiresAt: { gt: now },
        },
      });
      if (!resetToken) {
        throw new BadRequestException(
          'Password-reset token is invalid or expired.',
        );
      }

      await tx.user.update({
        where: { id: resetToken.userId },
        data: { password: hashedPassword },
      });

      const consumed = await tx.passwordResetToken.deleteMany({
        where: {
          id: resetToken.id,
          tokenHash,
          expiresAt: { gt: now },
        },
      });
      if (consumed.count !== 1) {
        throw new BadRequestException(
          'Password-reset token is invalid or expired.',
        );
      }
    });

    return {
      message: 'Password reset successfully. Please log in.',
    };
  }

  async login(loginDto: LoginDto) {
    const email = this.normalizeEmail(loginDto.email);
    const user = await this.userService.getUserByemail(email);
    if (!user) {
      throw new UnauthorizedException('Incorrect email or password');
    }

    const passwordMatches = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Incorrect email or password');
    }

    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
    };
    return {
      access_token: await this.jwtService.signAsync(payload),
    };
  }
}
