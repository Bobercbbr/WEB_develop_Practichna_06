import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs';

@Injectable()
export class TimingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('TIMING');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const startedAt = process.hrtime.bigint();

    const finish = (): void => {
      const durationMs =
        Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const duration = `${durationMs.toFixed(2)}ms`;

      if (!response.headersSent) {
        response.setHeader('X-Response-Time', duration);
      }

      this.logger.log(
        `Маршрут ${request.method} ${request.originalUrl} виконано за ${duration}`,
      );
    };

    return next.handle().pipe(tap({ next: finish, error: finish }));
  }
}
