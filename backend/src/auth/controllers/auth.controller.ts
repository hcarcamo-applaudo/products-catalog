import { CurrentUser, Public } from '@nestjs/authentication';
import { Body, Controller, Get, Header, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { LoginDto, RefreshDto, SessionTokensDto, SessionUserDto } from '../dtos/auth.dto.js';
import type { SessionUser } from '../repositories/session.repository.js';
import { SessionService } from '../services/session.service.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly sessions: SessionService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: SessionTokensDto })
  @ApiUnauthorizedResponse()
  @HttpCode(200)
  @Post('login')
  login(@Body() body: LoginDto) {
    return this.sessions.login(body);
  }

  @Public()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: SessionTokensDto })
  @ApiUnauthorizedResponse()
  @HttpCode(200)
  @Post('refresh')
  refresh(@Body() { refreshToken }: RefreshDto) {
    return this.sessions.refresh(refreshToken);
  }

  @Public()
  @ApiNoContentResponse()
  @HttpCode(204)
  @Post('logout')
  logout(@Body() { refreshToken }: RefreshDto) {
    return this.sessions.logout(refreshToken);
  }

  @ApiBearerAuth()
  @ApiOkResponse({ type: SessionUserDto })
  @ApiUnauthorizedResponse()
  @Header('Cache-Control', 'no-store')
  @Get('session')
  session(@CurrentUser() { username, role }: SessionUser): SessionUserDto {
    return { username, role };
  }
}
