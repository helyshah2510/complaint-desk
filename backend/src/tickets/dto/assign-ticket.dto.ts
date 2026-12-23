import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsPositive } from 'class-validator';
import { TicketPriority } from '../../entities/ticket.entity.js';

export class AssignTicketDto {
  @ApiProperty({ example: 2 })
  @IsInt()
  @IsPositive()
  assigneeId: number;

  @ApiProperty({ enum: TicketPriority })
  @IsEnum(TicketPriority)
  priority: TicketPriority;
}