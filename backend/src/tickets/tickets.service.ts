import { Injectable,NotFoundException,BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket,TicketStatus,TicketPriority } from '../entities/ticket.entity.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { TicketHistory } from '../entities/ticket-history.entity.js';
import { UserRole,User } from '../entities/user.entity.js';
import { AssignTicketDto } from './dto/assign-ticket.dto.js';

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

    findAll(userId: number, role: UserRole) {
        const order = { createdAt: 'ASC' as const };

        if (role === UserRole.CLIENT) {
            return this.tickets.find({ where: { clientId: userId }, order });
        }

        if (role === UserRole.STAFF) {
            return this.tickets.find({ where: { assigneeId: userId }, order });
        }

        if (role === UserRole.SENIOR) {
            return this.tickets.find({ order });
        }

        return []; // unknown role sees nothing
    }

    assign(ticketId: number, dto: AssignTicketDto, seniorId: number) {
        const DUE_HOURS = { high: 4, medium: 24, low: 48 };

        return this.tickets.manager.transaction(async (manager) => {
            const ticket = await manager.findOneBy(Ticket, { id: ticketId });
            if (!ticket) throw new NotFoundException('Ticket not found');

            if (
                ticket.status === TicketStatus.RESOLVED ||
                ticket.status === TicketStatus.CLOSED
            ) {
                throw new BadRequestException('This ticket is already finished');
            }

            const staff = await manager.findOneBy(User, { id: dto.assigneeId });
            if (!staff || staff.role !== UserRole.STAFF) {
                throw new BadRequestException('Assignee must be a staff member');
            }

            const oldValue = `assignee ${ticket.assigneeId}, priority ${ticket.priority}`;

            ticket.assigneeId = staff.id;
            ticket.priority = dto.priority;
            ticket.dueAt = new Date(
                ticket.createdAt.getTime() + DUE_HOURS[dto.priority] * 60 * 60 * 1000,
            );
            if (ticket.status === TicketStatus.OPEN) {
                ticket.status = TicketStatus.ASSIGNED;
            }

            if (ticket.isEscalated) ticket.priority = TicketPriority.HIGH;

            await manager.save(ticket);

            await manager.save(
                manager.create(TicketHistory, {
                    ticketId,
                    changedById: seniorId,
                    action: 'assigned',
                    oldValue,
                    newValue: `assignee ${staff.id}, priority ${ticket.priority}`,
                }),
            );

            return ticket;
        });
    }
}