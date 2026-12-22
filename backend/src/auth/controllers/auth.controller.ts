import { CurrentUser, Public } from '@nestjs/authentication';
import { Body, Controller, Get, Header, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard, throttlerMessage } from '@nestjs/throttler';
import { ApiErrorResponse, ApiSessionError, ApiUnexpectedError } from '../../common/decorators/api-error-response.decorator.js';
import { LoginDto } from '../dtos/login.dto.js';
import { RefreshDto } from '../dtos/refresh.dto.js';
import { SessionTokensDto } from '../dtos/session-tokens.dto.js';
import { SessionUserDto } from '../dtos/session-user.dto.js';
import type { SessionUser } from '../repositories/session.repository.js';
import { SessionService } from '../services/session.service.js';

const ApiInvalidRefreshBody = () => ApiErrorResponse(400, 'El token de renovación no tiene el formato requerido.', {
  tokenInvalido: { message: ['refreshToken must be longer than or equal to 43 characters'], error: 'Bad Request' },
});

@ApiTags('auth')
@ApiUnexpectedError()
@Controller('auth')
export class AuthController {
  constructor(private readonly sessions: SessionService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Iniciar sesión y reemplazar la sesión anterior de la cuenta' })
  @ApiOkResponse({ type: SessionTokensDto, description: 'Sesión iniciada.' })
  @ApiErrorResponse(400, 'El cuerpo de ingreso no es válido.', {
    usuarioInvalido: { message: ['username must be an email'], error: 'Bad Request' },
  })
  @ApiErrorResponse(401, 'Las credenciales no corresponden a una cuenta válida.', {
    credencialesInvalidas: { message: 'Credenciales inválidas', error: 'Unauthorized' },
  })
  @ApiErrorResponse(429, 'Se excedió el límite de intentos de ingreso.', {
    limiteExcedido: { message: throttlerMessage },
  })
  @HttpCode(200)
  @Post('login')
  login(@Body() body: LoginDto) {
    return this.sessions.login(body);
  }

  @Public()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Rotar el token de renovación sin extender la sesión' })
  @ApiOkResponse({ type: SessionTokensDto, description: 'Tokens renovados.' })
  @ApiInvalidRefreshBody()
  @ApiErrorResponse(401, 'El token es desconocido, ya se usó o la sesión no está vigente.', {
    sesionInvalida: { message: 'Sesión no válida', error: 'Unauthorized' },
  })
  @HttpCode(200)
  @Post('refresh')
  refresh(@Body() { refreshToken }: RefreshDto) {
    return this.sessions.refresh(refreshToken);
  }

  @Public()
  @ApiOperation({ summary: 'Cerrar sesión mediante el token de renovación' })
  @ApiNoContentResponse({ description: 'La sesión queda revocada o ya no estaba activa.' })
  @ApiInvalidRefreshBody()
  @HttpCode(204)
  @Post('logout')
  logout(@Body() { refreshToken }: RefreshDto) {
    return this.sessions.logout(refreshToken);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar al usuario de la sesión activa' })
  @ApiOkResponse({ type: SessionUserDto, description: 'Usuario y rol actuales de la sesión.' })
  @ApiSessionError()
  @Header('Cache-Control', 'no-store')
  @Get('session')
  session(@CurrentUser() { username, role }: SessionUser): SessionUserDto {
    return { username, role };
  }
}
