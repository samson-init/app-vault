import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import {
  ResponseCode,
  httpStatusFor,
} from '@/application/response/response-code';
import { ResponseResult } from '@/application/response/response-result';
import { firstValueFrom, of } from 'rxjs';
import { ApiResultInterceptor } from './api-result.interceptor';

describe('ApiResultInterceptor', () => {
  const interceptor = new ApiResultInterceptor();

  function createContext() {
    const response = {
      statusCode: 200,
      status(code: number) {
        this.statusCode = code;
        return this;
      },
    };
    return {
      context: new ExecutionContextHost([{}, response]),
      response,
    };
  }

  it('returns application results without wrapping them', async () => {
    const result = ResponseResult.success([{ id: 'role-1' }]);
    const { context, response } = createContext();

    const actual = await firstValueFrom(
      interceptor.intercept(context, { handle: () => of(result) }),
    );

    expect(actual).toBe(result);
    expect(response.statusCode).toBe(httpStatusFor[ResponseCode.SUCCESS]);
  });

  it('maps failed application results to their HTTP status', async () => {
    const result = ResponseResult.failed(ResponseCode.DATABASE_ERROR);
    const { context, response } = createContext();

    const actual = await firstValueFrom(
      interceptor.intercept(context, { handle: () => of(result) }),
    );

    expect(actual).toBe(result);
    expect(response.statusCode).toBe(
      httpStatusFor[ResponseCode.DATABASE_ERROR],
    );
  });

  it('wraps ordinary endpoint data in a ResponseResult', async () => {
    const data = [{ id: 'role-1' }];
    const { context, response } = createContext();

    const actual = await firstValueFrom(
      interceptor.intercept(context, { handle: () => of(data) }),
    );

    expect(actual).toEqual(ResponseResult.success(data));
    expect(response.statusCode).toBe(httpStatusFor[ResponseCode.SUCCESS]);
  });

  it('maps HTTP created responses to the created result code', async () => {
    const data = { id: 'role-1' };
    const { context, response } = createContext();
    response.statusCode = 201;

    const actual = await firstValueFrom(
      interceptor.intercept(context, { handle: () => of(data) }),
    );

    expect(actual).toEqual(
      ResponseResult.success(data, undefined, ResponseCode.CREATED),
    );
    expect(response.statusCode).toBe(httpStatusFor[ResponseCode.CREATED]);
  });
});
