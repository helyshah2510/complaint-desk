import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThan, Not, Repository } from 'typeorm';
import { Ticket, TicketPriority, TicketStatus } from '../entities/ticket.entity.js';
import { TicketHistory } from '../entities/ticket-history.entity.js';

@Injectable()
export class TicketsScheduler {
  constructor(
    @InjectRepository(Ticket)
    private tickets: Repository<Ticket>,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async escalateOverdue() {
    await this.tickets.manager.transaction(async (manager) => {
      const late = await manager.find(Ticket, {
        where: {
          dueAt: LessThan(new Date()),
          isEscalated: false,
          status: Not(In([TicketStatus.RESOLVED, TicketStatus.CLOSED])),
        },
      });

      for (const ticket of late) {
        const oldValue = `priority ${ticket.priority}`;
        ticket.priority = TicketPriority.HIGH;
        ticket.isEscalated = true;
        await manager.save(ticket);

        await manager.save(
          manager.create(TicketHistory, {
            ticketId: ticket.id,
            changedById: null, // the system did this
            action: 'escalated',
            oldValue,
            newValue: 'priority high',
          }),
        );
      }
    });
  }
}