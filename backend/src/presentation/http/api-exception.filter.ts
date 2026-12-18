import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { ResponseCode } from '@/application/response/response-code';
import { ResponseResult } from '@/application/response/response-result';
import { QueryFailedError } from 'typeorm';
import type { Response } from 'express';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const statusCode =
      exception instanceof HttpException ? exception.getStatus() : 500;
    const code = this.getResponseCode(exception, statusCode);
    const message =
      exception instanceof HttpException
        ? this.getMessage(exception, statusCode)
        : undefined;

    if (!(exception instanceof HttpException)) {
      this.logger.error(
        'Unhandled exception while processing a request.',
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const result = ResponseResult.failed(code, message);
    response.status(statusCode).json(result);
  }

  private getResponseCode(
    exception: unknown,
    statusCode: number,
  ): ResponseCode {
    if (exception instanceof QueryFailedError) {
      return ResponseCode.DATABASE_ERROR;
    }

    switch (statusCode) {
      case 400:
        return ResponseCode.BAD_REQUEST;
      case 401:
        return ResponseCode.UNAUTHORIZED;
      case 403:
        return ResponseCode.FORBIDDEN;
      case 404:
        return ResponseCode.NOT_FOUND;
      case 409:
        return ResponseCode.CONFLICT;
      case 422:
        return ResponseCode.VALIDATION_FAILED;
      case 503:
        return ResponseCode.SERVICE_UNAVAILABLE;
      default:
        return ResponseCode.INTERNAL_ERROR;
    }
  }

  private getMessage(exception: unknown, statusCode: number): string {
    if (statusCode >= 500) return 'Internal server error.';
    if (!(exception instanceof HttpException)) return 'Request failed.';

    const payload = exception.getResponse();
    if (typeof payload === 'string') return payload;
    if (
      typeof payload === 'object' &&
      payload !== null &&
      'message' in payload
    ) {
      const { message } = payload;
      if (typeof message === 'string') return message;
      if (Array.isArray(message)) return message.join('; ');
    }
    return exception.message;
  }
}
