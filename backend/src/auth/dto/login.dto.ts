import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'riya@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Test@1234' })
  @IsString()
  password: string;
}