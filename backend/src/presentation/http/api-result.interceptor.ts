import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import {
  httpStatusFor,
  ResponseCode,
} from '@/application/response/response-code';
import { ResponseResult } from '@/application/response/response-result';
import type { Response } from 'express';
import { map, Observable } from 'rxjs';

@Injectable()
export class ApiResultInterceptor implements NestInterceptor<
  unknown,
  ResponseResult<unknown>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ResponseResult<unknown>> {
    const response = context.switchToHttp().getResponse<Response>();
    return next.handle().pipe(
      map((data: unknown) => {
        const code =
          response.statusCode === 201
            ? ResponseCode.CREATED
            : response.statusCode === 204
              ? ResponseCode.DELETED
              : ResponseCode.SUCCESS;
        const result =
          data instanceof ResponseResult
            ? data
            : ResponseResult.success(data, undefined, code);
        response.status(httpStatusFor[result.code]);
        return result;
      }),
    );
  }
}
