import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GoogleSignInDto {
  @ApiProperty({
    description:
      'Google OIDC ID token issued by Google Identity Services (Web) or Expo Google Auth (Android). Verified cryptographically server-side.',
  })
  @IsString()
  @IsNotEmpty()
  idToken!: string;

  @ApiPropertyOptional({
    enum: ['web', 'android'],
    default: 'web',
    description: 'Client platform originating the session (Web or Android only).',
  })
  @IsOptional()
  @IsIn(['web', 'android'])
  platform?: 'web' | 'android';
}

export class EmailRegisterDto {
  @ApiProperty({ example: 'player@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ minLength: 2, maxLength: 32, example: 'Alex Carter' })
  @IsString()
  @MinLength(2)
  @MaxLength(32)
  displayName!: string;

  @ApiPropertyOptional({ enum: ['web', 'android'], default: 'web' })
  @IsOptional()
  @IsIn(['web', 'android'])
  platform?: 'web' | 'android';
}

export class EmailLoginDto {
  @ApiProperty({ example: 'player@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({ enum: ['web', 'android'], default: 'web' })
  @IsOptional()
  @IsIn(['web', 'android'])
  platform?: 'web' | 'android';
}
