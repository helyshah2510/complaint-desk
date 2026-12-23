import { Module } from '@nestjs/common';
import { TicketsService } from './tickets.service.js';
import { TicketsController } from './tickets.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ticket } from '../entities/ticket.entity.js';
import { AuthModule } from '../auth/auth.module.js';
import { TicketHistory } from '../entities/ticket-history.entity.js';
import { TicketsScheduler } from './tickets.scheduler.js';
import { Comment } from '../entities/comment.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Ticket,TicketHistory,Comment]),AuthModule],
  providers: [TicketsService,TicketsScheduler],
  controllers: [TicketsController]
})
export class TicketsModule {}
