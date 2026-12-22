import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Riya Shah' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'riya@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Test@1234', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;
}