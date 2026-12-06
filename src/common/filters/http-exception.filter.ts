import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch(HttpException)
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();
    const statusCode = exception.getStatus();
    const exceptionResponse = exception.getResponse();
    const path = request.originalUrl ?? request.url;
    const message = this.extractMessage(exceptionResponse);
    const error = this.extractErrorName(exceptionResponse, exception);

    const payload = {
      success: false,
      statusCode,
      timestamp: new Date().toISOString(),
      path,
      method: request.method,
      error,
      message,
    };

    this.logger.warn(
      `${request.method} ${path} -> ${statusCode} ${JSON.stringify(message)}`,
    );

    response.status(statusCode).json(payload);
  }

  private extractMessage(response: string | object): string[] {
    if (typeof response === 'string') {
      return [response];
    }

    const message = (response as { message?: string | string[] }).message;

    if (Array.isArray(message)) {
      return message;
    }

    if (typeof message === 'string') {
      return [message];
    }

    return ['Непередбачена помилка'];
  }

  private extractErrorName(
    response: string | object,
    exception: HttpException,
  ): string {
    if (typeof response === 'object' && response !== null) {
      const error = (response as { error?: string }).error;

      if (typeof error === 'string') {
        return error;
      }
    }

    return exception.name.replace(/Exception$/, '') || 'Error';
  }
}
