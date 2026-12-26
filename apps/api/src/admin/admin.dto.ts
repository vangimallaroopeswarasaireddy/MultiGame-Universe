import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AdminUpdateGameDto {
  @ApiPropertyOptional({ enum: ['planned', 'in_development', 'playable'] })
  @IsOptional()
  @IsIn(['planned', 'in_development', 'playable'])
  status?: 'planned' | 'in_development' | 'playable';

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;
}

export class AdminUpdateReportDto {
  @ApiProperty({ enum: ['open', 'reviewed', 'dismissed', 'actioned'] })
  @IsIn(['open', 'reviewed', 'dismissed', 'actioned'])
  status!: 'open' | 'reviewed' | 'dismissed' | 'actioned';

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class AdminUpdateUserDto {
  @ApiPropertyOptional({ enum: ['player', 'admin'] })
  @IsOptional()
  @IsIn(['player', 'admin'])
  role?: 'player' | 'admin';

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
