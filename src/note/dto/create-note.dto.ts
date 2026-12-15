import { IsNotEmpty } from "class-validator";
import { ApiProperty } from '@nestjs/swagger';

export class CreateNoteDto {
    @IsNotEmpty()
    @ApiProperty({ example: 'My note', description: 'Note title' })
    title: string;
    @IsNotEmpty()
    @ApiProperty({ example: 'Note content', description: 'Note content' })
    content: string;
}
