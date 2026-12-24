import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UsersModule } from '../users/users.module.js';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { Reflector } from '@nestjs/core';

@Module({
  imports: [UsersModule,JwtModule.registerAsync({
    inject:[ConfigService],
    useFactory:(config:ConfigService)=>({
      secret:config.get<string>('JWT_SECRET'),
      signOptions:{expiresIn:'1h'},
    }),
  }),],
  controllers: [AuthController],
  providers: [AuthService,JwtAuthGuard,Reflector],
  exports: [JwtModule,JwtAuthGuard]
})
export class AuthModule {}
