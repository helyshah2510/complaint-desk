import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { TicketStatus } from '../../entities/ticket.entity.js';

export class UpdateStatusDto {
  @ApiProperty({
    enum: ['in_progress', 'resolved', 'closed'],
    example: 'in_progress',
  })
  @IsEnum(TicketStatus)
  status: TicketStatus;
}