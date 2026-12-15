import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, Query, ParseIntPipe } from '@nestjs/common';
import { NoteService } from './note.service.js';
import { CreateNoteDto } from './dto/create-note.dto.js';
import { UpdateNoteDto } from './dto/update-note.dto.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';

@Controller('api/note')
@ApiBearerAuth('JWT-auth')
export class NoteController {
  constructor(private readonly noteService: NoteService) {}

  @UseGuards(AuthGuard)
  @Post('create')
  create(@Body() createNoteDto: CreateNoteDto, @Request() req:{user :{ sub:number}}) {
    return this.noteService.create(createNoteDto,req.user.sub);
  }

  @UseGuards(AuthGuard)
  @Get('count')
  count(@Request() req:{user :{ sub:number}}) {
    return this.noteService.count(req.user.sub);
  }

  @UseGuards(AuthGuard)  
  @Get('all')
  @ApiQuery({ name: 'take', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'skip', required: false, type: Number, example: 0 })
  findAll(@Request() req:{user :{ sub:number}},
  @Query('take', new ParseIntPipe({optional: true})) take?: number,
  @Query('skip',  new ParseIntPipe({optional: true})) skip?: number,
) {

    return this.noteService.findAll( {take:take ||10 ,skip:skip ||0},req.user.sub);
  }

  @UseGuards(AuthGuard)
  @Get(':id')
  @ApiParam({ name: 'id', required: true, type: Number })
  findOne(@Param('id' ,ParseIntPipe) id: number,
  @Request() req:{user :{ sub:number}}) {
    return this.noteService.findOne(id , req.user.sub);
  }

  @UseGuards(AuthGuard)
  @Patch(':id')
  @ApiParam({ name: 'id', required: true, type: Number })
  update(@Param('id', ParseIntPipe) id: number,
   @Body() updateNoteDto: UpdateNoteDto,
  @Request() req:{user :{ sub:number}}) {
    return this.noteService.update(id, updateNoteDto ,req.user.sub);
  }

  @UseGuards(AuthGuard)
  @Delete(':id')
  @ApiParam({ name: 'id', required: true, type: Number })
  remove(@Param('id', ParseIntPipe) id: number,
  @Request() req:{user :{ sub:number}}) {
    return this.noteService.remove(id ,req.user.sub);
  }
}
