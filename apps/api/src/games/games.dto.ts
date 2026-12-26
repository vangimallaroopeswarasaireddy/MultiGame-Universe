import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GamesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ enum: ['all', 'planned', 'in_development', 'playable'] })
  @IsOptional()
  @IsIn(['all', 'planned', 'in_development', 'playable'])
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;
}

export class CreateTournamentDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  gameSlug!: string;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(400)
  description?: string;

  @ApiPropertyOptional({ enum: ['single_elimination', 'round_robin'] })
  @IsOptional()
  @IsIn(['single_elimination', 'round_robin'])
  format?: 'single_elimination' | 'round_robin';

  @ApiPropertyOptional({ minimum: 2, maximum: 128 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2)
  @Max(128)
  maxParticipants?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startsAt?: string | null;
}
