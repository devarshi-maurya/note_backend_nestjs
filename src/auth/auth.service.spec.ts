import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import { UserService } from '../user/user.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UserService,
          useValue: { getUserByemail: vi.fn().mockResolvedValue(null) },
        },
        { provide: JwtService, useValue: {} },
        {
          provide: PrismaService,
          useValue: {
            pendingRegistration: { upsert: vi.fn().mockResolvedValue(undefined) },
          },
        },
        {
          provide: MailService,
          useValue: { sendRegistrationEmail: vi.fn().mockResolvedValue(undefined) },
        },
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn((key: string) =>
              key === 'AUTH_EMAIL_COOLDOWN_SECONDS' ? '42' : undefined,
            ),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('reports the configured remaining email cooldown', async () => {
    const request = { email: 'person@example.com' };
    await service.register(request);

    await expect(service.register(request)).rejects.toMatchObject({
      response:
        'Please wait 42 seconds before requesting another email.',
      status: 429,
    });
  });
});
