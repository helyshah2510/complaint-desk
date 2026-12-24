import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Riya Shah' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'riya@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Test@1234', minLength: 9, maxLength: 9 })
  @IsString()
  @Length(9, 9)
  password: string;
}