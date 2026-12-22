import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
} from 'typeorm';
import { Ticket } from './ticket.entity.js';
import { User } from './user.entity.js';

@Entity('ticket_history')
export class TicketHistory {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => Ticket, { nullable: false })
    @JoinColumn({ name: 'ticketId' })
    ticket: Ticket;

    @Column()
    ticketId: number;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'changedById' })
    changedBy: User | null;

    @Column({ type: 'int', nullable: true })
    changedById: number | null;

    @Column()
    action: string;

    @Column({ type: 'text', nullable: true })
    oldValue: string | null;

    @Column({ type: 'text', nullable: true })
    newValue: string | null;

    @CreateDateColumn()
    createdAt: Date;
}