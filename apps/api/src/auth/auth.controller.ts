import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { EmailLoginDto, EmailRegisterDto, GoogleSignInDto } from './auth.dto';
import { extractBearerToken } from './auth.guards';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('providers')
  @ApiOperation({
    summary: 'List supported authentication providers and real configuration status',
  })
  getProviders() {
    return { providers: this.authService.getProviderInfo() };
  }

  @Post('google')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Verify Google OIDC ID token server-side and issue a revocable database-backed session token',
  })
  @ApiResponse({ status: 200, description: 'Authenticated session issued.' })
  @ApiResponse({ status: 401, description: 'Invalid or unverified Google ID token.' })
  @ApiResponse({
    status: 503,
    description: 'Google OAuth credentials are not configured on the server.',
  })
  async googleSignIn(
    @Body() dto: GoogleSignInDto,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.authService.signInWithGoogle(
      dto.idToken,
      dto.platform ?? 'web',
      userAgent,
    );
  }

  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register a new email + password account with salted scrypt hashing',
  })
  @ApiResponse({ status: 201, description: 'Account created and session issued.' })
  @ApiResponse({ status: 409, description: 'Email already registered.' })
  async registerWithEmail(
    @Body() dto: EmailRegisterDto,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.authService.registerWithEmail(
      dto.email,
      dto.password,
      dto.displayName,
      dto.platform ?? 'web',
      userAgent,
    );
  }

  @Post('login')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sign in with email + password and issue a revocable DB session token',
  })
  @ApiResponse({ status: 200, description: 'Authenticated session issued.' })
  @ApiResponse({ status: 401, description: 'Invalid email or password.' })
  async loginWithEmail(
    @Body() dto: EmailLoginDto,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.authService.loginWithEmail(
      dto.email,
      dto.password,
      dto.platform ?? 'web',
      userAgent,
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke the active database session token' })
  async logout(@Headers('authorization') authHeader?: string) {
    const token = extractBearerToken(authHeader);
    await this.authService.revokeSession(token ?? undefined);
    return { status: 'signed_out' };
  }
}
