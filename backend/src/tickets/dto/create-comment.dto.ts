import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength } from 'class-validator';

export class CreateCommentDto {
    @ApiProperty({ example: 'Any update on my complaint?' })
    @IsString()
    @Matches(/\S/, { message: 'message cannot be empty' })
    @MaxLength(1000)
    message: string;
}