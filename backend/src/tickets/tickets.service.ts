import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket, TicketStatus, TicketPriority } from '../entities/ticket.entity.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { TicketHistory } from '../entities/ticket-history.entity.js';
import { UserRole, User } from '../entities/user.entity.js';
import { AssignTicketDto } from './dto/assign-ticket.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { Comment } from '../entities/comment.entity.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';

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

    async findAll(userId: number, role: UserRole) {
        const where =
            role === UserRole.CLIENT ? { clientId: userId }
                : role === UserRole.STAFF ? { assigneeId: userId }
                    : role === UserRole.SENIOR ? {}
                        : null;
        if (!where) return [];

        const tickets = await this.tickets.find({
            where,
            relations: { assignee: true, client: true },
            order: { createdAt: 'ASC' },
        });

        if (tickets.length === 0) return [];

        const latestComments = await this.tickets.manager
            .createQueryBuilder(Comment, 'c')
            .distinctOn(['c.ticketId'])
            .where('c.ticketId IN (:...ticketIds)', {
                ticketIds: tickets.map((t) => t.id),
            })
            .orderBy('c.ticketId', 'ASC')
            .addOrderBy('c.createdAt', 'DESC')
            .addOrderBy('c.id', 'DESC')
            .getMany();

        const latestByTicket = new Map(
            latestComments.map((c) => [c.ticketId, c]),
        );

        return tickets.map(({ assignee, client, ...ticket }) => {
            const lastComment = latestByTicket.get(ticket.id);
            return {
                ...ticket,
                assigneeName: assignee?.name ?? null,
                clientName: client?.name ?? null,
                lastCommentAt: lastComment?.createdAt ?? null,
                lastCommentAuthorId: lastComment?.authorId ?? null,
            };
        });
    }

    // The security guard: gives the ticket only if this user may see it
    private async getVisibleTicket(ticketId: number, userId: number, role: UserRole) {
        const ticket = await this.tickets.findOneBy({ id: ticketId });

        const canSee =
            ticket &&
            (role === UserRole.SENIOR ||
                (role === UserRole.CLIENT && ticket.clientId === userId) ||
                (role === UserRole.STAFF && ticket.assigneeId === userId));

        if (!canSee) throw new NotFoundException('Ticket not found');

        return ticket;
    }

    async findOne(ticketId: number, userId: number, role: UserRole) {
        const ticket = await this.getVisibleTicket(ticketId, userId, role);

        const history = await this.tickets.manager.find(TicketHistory, {
            where: { ticketId },
            order: { createdAt: 'ASC' },
        });

        return { ...ticket, history };
    }

    async addComment(ticketId: number, dto: CreateCommentDto, userId: number, role: UserRole) {
        const ticket = await this.getVisibleTicket(ticketId, userId, role);

        if (ticket.status === TicketStatus.CLOSED) {
            throw new BadRequestException('This ticket is closed. Please raise a new one');
        }

        const repo = this.tickets.manager.getRepository(Comment);

        return repo.save(
            repo.create({ ticketId, authorId: userId, message: dto.message }),
        );
    }

    async findComments(ticketId: number, userId: number, role: UserRole) {
        await this.getVisibleTicket(ticketId, userId, role);

        const comments = await this.tickets.manager.find(Comment, {
            where: { ticketId },
            relations: { author: true },
            order: { createdAt: 'ASC' },
        });

        return comments.map(({ author, ...comment }) => ({
            ...comment,
            authorName: author.name,
            authorRole: author.role,
        }));
    }

    findStaff() {
        return this.tickets.manager.find(User, {
            where: { role: UserRole.STAFF },
            select: { id: true, name: true },
            order: { name: 'ASC' },
        });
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
            ticket.assigneeId = staff.id;
            ticket.priority = dto.priority;

            // 👇 this replaces your old dueAt lines
            if (!ticket.isEscalated) {
                ticket.dueAt = new Date(
                    ticket.createdAt.getTime() + DUE_HOURS[dto.priority] * 60 * 60 * 1000,
                );
            }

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
                    newValue: `assignee ${staff.name}, priority ${ticket.priority}`,
                }),
            );

            return ticket;
        });
    }
    updateStatus(ticketId: number, dto: UpdateStatusDto, staffId: number) {
        // the only move allowed from each status
        const NEXT: Partial<Record<TicketStatus, TicketStatus>> = {
            [TicketStatus.ASSIGNED]: TicketStatus.IN_PROGRESS,
            [TicketStatus.IN_PROGRESS]: TicketStatus.RESOLVED,
            [TicketStatus.RESOLVED]: TicketStatus.CLOSED,
        };

        return this.tickets.manager.transaction(async (manager) => {
            const ticket = await manager.findOneBy(Ticket, { id: ticketId });
            if (!ticket) throw new NotFoundException('Ticket not found');

            if (ticket.assigneeId !== staffId) {
                throw new ForbiddenException('This ticket is not assigned to you');
            }

            if (NEXT[ticket.status] !== dto.status) {
                throw new BadRequestException(
                    `Cannot move from ${ticket.status} to ${dto.status}`,
                );
            }

            const oldValue = ticket.status;
            ticket.status = dto.status;
            await manager.save(ticket);

            await manager.save(
                manager.create(TicketHistory, {
                    ticketId,
                    changedById: staffId,
                    action: 'status_changed',
                    oldValue,
                    newValue: dto.status,
                }),
            );

            return ticket;
        });
    }
}