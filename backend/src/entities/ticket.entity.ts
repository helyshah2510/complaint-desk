import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity.js';

export enum TicketStatus {
    OPEN = 'open',
    ASSIGNED = 'assigned',
    IN_PROGRESS = 'in_progress',
    RESOLVED = 'resolved',
    CLOSED = 'closed',
}

export enum TicketPriority {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
}

@Entity('tickets')
export class Ticket {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    title: string;

    @Column({ type: 'text' })
    description: string;

    @Column({
        type: 'enum',
        enum: TicketStatus,
        default: TicketStatus.OPEN,
    })
    status: TicketStatus;

    @Column({ type: 'enum', enum: TicketPriority, nullable: true })
    priority: TicketPriority | null;

    @ManyToOne(() => User, { nullable: false })
    @JoinColumn({ name: 'clientId' })
    client: User;

    @Column()
    clientId: number;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'assigneeId' })
    assignee: User | null;

    @Column({ type: 'int', nullable: true })
    assigneeId: number | null;

    @Column({ type: 'timestamptz', nullable: true })
    dueAt: Date | null;

    @Column({ default: false })
    isEscalated: boolean;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
}