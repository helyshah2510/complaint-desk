import { Controller, Post, Get, Body, UseGuards, Req } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RolesGuard } from './roles.guard.js';
import { UserRole } from '../entities/user.entity.js';
import { Roles } from './roles.decorator.js';

@Controller('auth')
export class AuthController {
    constructor(private authService: AuthService) { }

    @Post('register')
    register(@Body() dto: RegisterDto) {
        return this.authService.register(dto);
    }

    @Post('login')
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto);
    }

    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Get('me')
    me(@Req() req: any) {
        return req.user;
    }

    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.SENIOR)
    @Get('admin-test')
    adminTest() {
        return { message: 'Welcome, senior' };
    }
}