import {
    Body,
    Controller,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserRole } from '../entities/user.entity.js';
import { TicketsService } from './tickets.service.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { AssignTicketDto } from './dto/assign-ticket.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';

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

    // Fixed word: must stay above ':id'
    @Roles(UserRole.SENIOR)
    @Get('staff')
    findStaff() {
        return this.ticketsService.findStaff();
    }

    @Roles(UserRole.CLIENT, UserRole.STAFF, UserRole.SENIOR)
    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
        return this.ticketsService.findOne(id, req.user.sub, req.user.role);
    }

    @Roles(UserRole.SENIOR)
    @Patch(':id/assign')
    assign(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: AssignTicketDto,
        @Req() req: any,
    ) {
        return this.ticketsService.assign(id, dto, req.user.sub);
    }

    @Roles(UserRole.STAFF)
    @Patch(':id/status')
    updateStatus(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateStatusDto,
        @Req() req: any,
    ) {
        return this.ticketsService.updateStatus(id, dto, req.user.sub);
    }
    
    @Roles(UserRole.CLIENT, UserRole.STAFF, UserRole.SENIOR)
    @Get(':id/comments')
    findComments(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
        return this.ticketsService.findComments(id, req.user.sub, req.user.role);
    }

    @Roles(UserRole.CLIENT, UserRole.STAFF, UserRole.SENIOR)
    @Post(':id/comments')
    addComment(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: CreateCommentDto,
        @Req() req: any,
    ) {
        return this.ticketsService.addComment(id, dto, req.user.sub, req.user.role);
    }
}