import {
  IsBoolean,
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

export class CreateRoomDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  gameSlug!: string;

  @ApiProperty({ minLength: 2, maxLength: 60 })
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name!: string;

  @ApiPropertyOptional({ default: 'private_room' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  modeCode?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;

  @ApiPropertyOptional({ minimum: 2, maximum: 8, default: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2)
  @Max(8)
  maxPlayers?: number;
}

export class MatchmakeDto {
  @ApiProperty({ example: 'chess' })
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  gameSlug!: string;
}
