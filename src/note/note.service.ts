import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import { CreateNoteDto } from './dto/create-note.dto.js';
import { UpdateNoteDto } from './dto/update-note.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class NoteService {
     constructor(private readonly prismaService: PrismaService
      ) {}
      
  async create(createNoteDto: CreateNoteDto ,userId:number) {
    // return 'This action adds a new note';

    return await this.prismaService.note.create({ data: {
      title: createNoteDto.title,
      content: createNoteDto.content,
      userId,
    } });
  }

  async findAll({ take, skip }: { take?: number; skip?: number }, userId: number) {
    return await this.prismaService.note.findMany({
      where: { userId },
      take,
      skip,
    });
  }

  async count(userId: number) {
    const count = await this.prismaService.note.count({ where: { userId } });
    return { count };
  }

  async findOne(id: number , userId: number) {
    const note = await this.prismaService.note.findFirst({ where: { id } });
    if(!note) {
      throw new  NotFoundException('Note not found');
    }
    if(note?.userId !== userId) {
      throw new ForbiddenException('You are not authorized to access this note');
    }
    return note;
  }

  async update(id: number, updateNoteDto: UpdateNoteDto, userId: number) {
    const note = await this.prismaService.note.findFirst({ where: { id } });
    if(!note) {
      throw new  NotFoundException('Note not found');
    }
    if(note?.userId !== userId) {
      throw new ForbiddenException('You are not authorized to access this note');
    }
    return await this.prismaService.note.update({
      where: { id },
      data: { ...updateNoteDto },
    });
  }

  async remove(id: number, userId: number) {
    
    try{
      await this.prismaService.note.delete({ where: { id , userId} });
    } catch (error) {
      throw new NotFoundException('Note not found');
    }
  }
}
