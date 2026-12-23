import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateTicketDto {
  @ApiProperty({ example: 'Deposit not showing' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @ApiProperty({
    example: 'I added money yesterday but my balance has not changed.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description: string;
}