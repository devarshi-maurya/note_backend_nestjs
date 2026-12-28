import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import { CreateNoteDto } from './dto/create-note.dto.js';
import { UpdateNoteDto } from './dto/update-note.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class NoteService {
  constructor(private readonly prismaService: PrismaService
  ) { }

  async create(createNoteDto: CreateNoteDto, userId: number) {
    // return 'This action adds a new note';

    return await this.prismaService.note.create({
      data: {
        title: createNoteDto.title,
        content: createNoteDto.content,
        userId,
      }
    });
  }

  async findAll(
    { take, skip }: { take: number; skip: number },
    userId: number,
  ) {
    return this.prismaService.note.findMany({
      where: { userId },
      take,
      skip,
      orderBy: {
        updatedAt: "desc",
      },
    });
  }

  async count(userId: number) {
    const count = await this.prismaService.note.count({ where: { userId } });
    return { count };
  }

  async findOne(id: number, userId: number) {
    const note = await this.prismaService.note.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!note) {
      throw new NotFoundException('Note not found');
    }

    return note;
  }

  async update(
    id: number,
    updateNoteDto: UpdateNoteDto,
    userId: number,
  ) {
    const result = await this.prismaService.note.updateMany({
      where: {
        id,
        userId,
      },
      data: updateNoteDto,
    });

    if (result.count === 0) {
      throw new NotFoundException('Note not found');
    }

    return this.findOne(id, userId);
  }

  async remove(id: number, userId: number) {

    try {
      await this.prismaService.note.delete({ where: { id, userId } });
    } catch (error) {
      throw new NotFoundException('Note not found');
    }
    return { message: 'Note deleted successfully' };
  }
}
