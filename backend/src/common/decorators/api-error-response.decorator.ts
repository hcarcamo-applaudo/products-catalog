import { ApiResponse } from '@nestjs/swagger';

interface ErrorExample {
  message: string | string[];
  error?: string;
  errorCode?: string;
  incidentId?: string;
}

export function ApiErrorResponse(status: number, description: string, examples: Record<string, ErrorExample>) {
  return ApiResponse({
    status,
    description,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['statusCode', 'message'],
          properties: {
            statusCode: { type: 'integer', enum: [status] },
            message: { oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] },
            error: { type: 'string' },
            errorCode: { type: 'string' },
            incidentId: { type: 'string', format: 'uuid' },
          },
        },
        examples: Object.fromEntries(Object.entries(examples).map(([name, example]) => [name, {
          value: { statusCode: status, ...example },
        }])),
      },
    },
  });
}

export const ApiSessionError = () => ApiErrorResponse(401, 'Falta el token Bearer o la sesión no es válida.', {
  sinCredencial: { message: 'Unauthorized', errorCode: 'missing_credentials' },
  sesionInvalida: { message: 'Sesión no válida', error: 'Unauthorized' },
});

export const ApiRoleError = () => ApiErrorResponse(403, 'El rol de la cuenta no permite esta operación.', {
  rolNoAutorizado: { message: 'Rol no autorizado', error: 'Forbidden' },
});

export const ApiUnexpectedError = () => ApiErrorResponse(500, 'Fallo inesperado. Usa el identificador para informar la incidencia.', {
  errorInesperado: { message: 'Error inesperado', incidentId: '1c9cd1e9-a6c4-46a0-a239-b68bc535937d' },
});
