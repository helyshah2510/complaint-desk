import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket } from '../entities/ticket.entity.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { TicketHistory } from '../entities/ticket-history.entity.js';

@Injectable()
export class TicketsService {
    constructor(
        @InjectRepository(Ticket)
        private tickets: Repository<Ticket>,
    ) { }

    create(dto: CreateTicketDto, clientId: number) {
        return this.tickets.manager.transaction(async (manager) => {
            const ticket = await manager.save(
                manager.create(Ticket, {
                    title: dto.title,
                    description: dto.description,
                    clientId,
                }),
            );

            await manager.save(
                manager.create(TicketHistory, {
                    ticketId: ticket.id,
                    changedById: clientId,
                    action: 'created',
                }),
            );

            return ticket;
        });
    }
}