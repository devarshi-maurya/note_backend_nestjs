import { Test, TestingModule } from '@nestjs/testing';
import { NoteService } from './note.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { vi } from 'vitest';

describe('NoteService', () => {
  let service: NoteService;
  const count = vi.fn();

  beforeEach(async () => {
    count.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NoteService,
        {
          provide: PrismaService,
          useValue: { note: { count } },
        },
      ],
    }).compile();

    service = module.get<NoteService>(NoteService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('counts notes belonging only to the requested user', async () => {
    count.mockResolvedValue(3);

    await expect(service.count(42)).resolves.toEqual({ count: 3 });
    expect(count).toHaveBeenCalledWith({ where: { userId: 42 } });
  });
});
