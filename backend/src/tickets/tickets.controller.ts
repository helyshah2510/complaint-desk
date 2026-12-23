import { Body, Controller, Post, Req, UseGuards,Get} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserRole } from '../entities/user.entity.js';
import { TicketsService } from './tickets.service.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tickets')
export class TicketsController {
    constructor(private ticketsService: TicketsService) { }

    @Roles(UserRole.CLIENT)
    @Post()
    create(@Body() dto: CreateTicketDto, @Req() req: any) {
        return this.ticketsService.create(dto, req.user.sub);
    }

    @Roles(UserRole.CLIENT, UserRole.STAFF, UserRole.SENIOR)
    @Get()
    findAll(@Req() req: any) {
        return this.ticketsService.findAll(req.user.sub, req.user.role);
    }
}