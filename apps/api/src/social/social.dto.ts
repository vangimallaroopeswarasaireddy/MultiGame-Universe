import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class FriendRequestDto {
  @ApiProperty()
  @IsUUID()
  addresseeUserId!: string;
}

export class RespondFriendDto {
  @ApiProperty({ enum: ['accept', 'decline'] })
  @IsIn(['accept', 'decline'])
  action!: 'accept' | 'decline';
}

export class BlockUserDto {
  @ApiProperty()
  @IsUUID()
  blockedUserId!: string;
}

export class ReportPlayerDto {
  @ApiProperty()
  @IsUUID()
  reportedUserId!: string;

  @ApiProperty({ example: 'unsportsmanlike_conduct' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  reason!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  details?: string;
}

export class SyncLevelProgressDto {
  @ApiProperty({ minimum: 1, maximum: 270 })
  @IsInt()
  @Min(1)
  @Max(270)
  unlockedLevel!: number;

  @ApiProperty({ minimum: 1, maximum: 270 })
  @IsInt()
  @Min(1)
  @Max(270)
  lastLevel!: number;

  @ApiProperty({ type: [Number] })
  @IsArray()
  @ArrayMaxSize(270)
  @IsInt({ each: true })
  completedLevels!: number[];
}
