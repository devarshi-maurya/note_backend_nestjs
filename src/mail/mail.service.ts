import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transporter: Transporter | null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('MAIL_HOST');
    if (!host) {
      this.transporter = null;
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port: this.getPositiveNumber('MAIL_PORT', 587),
      secure: this.configService.get<string>('MAIL_SECURE', 'false') === 'true',
      auth: this.configService.get<string>('MAIL_USER')
        ? {
            user: this.configService.getOrThrow<string>('MAIL_USER'),
            pass: this.configService.getOrThrow<string>('MAIL_PASSWORD'),
          }
        : undefined,
    });
  }

  async sendRegistrationEmail(email: string, rawToken: string): Promise<void> {
    const transporter = this.getTransporter();
    const url = this.buildLink(
      '/complete-registration',
      rawToken,
    );
    await transporter.sendMail({
      from: this.configService.getOrThrow<string>('MAIL_FROM'),
      to: email,
      subject: 'Complete your Notes App registration',
      text: `Open this link to complete registration: ${url}`,
      html: `<p>Open this link to complete registration:</p><p><a href="${this.escapeHtml(url)}">Complete registration</a></p>`,
    });
  }

  async sendPasswordResetEmail(email: string, rawToken: string): Promise<void> {
    const transporter = this.getTransporter();
    const url = this.buildLink('/reset-password', rawToken);
    await transporter.sendMail({
      from: this.configService.getOrThrow<string>('MAIL_FROM'),
      to: email,
      subject: 'Reset your Notes App password',
      text: `Open this link to reset your password: ${url}`,
      html: `<p>Open this link to reset your password:</p><p><a href="${this.escapeHtml(url)}">Reset password</a></p>`,
    });
  }

  private buildLink(path: string, rawToken: string): string {
    const frontendUrl = this.configService
      .get<string>('FRONTEND_URL', 'http://localhost:5173')
      .replace(/\/$/, '');
    const url = new URL(`${frontendUrl}${path}`);
    url.searchParams.set('token', rawToken);
    return url.toString();
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      };
      return entities[character];
    });
  }

  private getTransporter(): Transporter {
    if (!this.transporter) {
      throw new ServiceUnavailableException(
        'Email service is not configured.',
      );
    }
    return this.transporter;
  }

  private getPositiveNumber(key: string, fallback: number): number {
    const value = Number(this.configService.get<string>(key));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }
}
