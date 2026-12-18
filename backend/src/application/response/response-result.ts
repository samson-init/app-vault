import { ResponseCode } from './response-code';

const defaultMessages: Record<ResponseCode, string> = {
  [ResponseCode.SUCCESS]: 'Request successful',
  [ResponseCode.CREATED]: 'Created successfully',
  [ResponseCode.UPDATED]: 'Updated successfully',
  [ResponseCode.DELETED]: 'Deleted successfully',
  [ResponseCode.BAD_REQUEST]: 'Bad request',
  [ResponseCode.VALIDATION_FAILED]: 'Validation failed',
  [ResponseCode.MISSING_FIELD]: 'A required field is missing',
  [ResponseCode.INVALID_FORMAT]: 'Invalid format',
  [ResponseCode.UNAUTHORIZED]: 'Authentication required',
  [ResponseCode.INVALID_CREDENTIALS]: 'Invalid credentials',
  [ResponseCode.TOKEN_EXPIRED]: 'Your session has expired',
  [ResponseCode.FORBIDDEN]: 'You do not have permission to do this',
  [ResponseCode.NOT_FOUND]: 'Resource not found',
  [ResponseCode.ALREADY_EXISTS]: 'Resource already exists',
  [ResponseCode.CONFLICT]: 'Conflict with the current state',
  [ResponseCode.OPERATION_NOT_ALLOWED]: 'Operation not allowed',
  [ResponseCode.AI_JOB_FAILED]: 'AI job failed',
  [ResponseCode.INTERNAL_ERROR]: 'Something went wrong',
  [ResponseCode.DATABASE_ERROR]: 'Database error',
  [ResponseCode.SERVICE_UNAVAILABLE]: 'Service temporarily unavailable',
};

export class ResponseResult<T = unknown> {
  private constructor(
    readonly isSuccess: boolean,
    readonly code: ResponseCode,
    readonly message: string,
    readonly data: T | null,
  ) {}

  static success<T = unknown>(
    data?: T,
    message?: string,
    code: ResponseCode = ResponseCode.SUCCESS,
  ): ResponseResult<T> {
    return new ResponseResult<T>(
      true,
      code,
      message ?? defaultMessages[code],
      data === undefined ? null : data,
    );
  }

  static failed<T = never>(
    code: ResponseCode = ResponseCode.INTERNAL_ERROR,
    message?: string,
    data?: T,
  ): ResponseResult<T> {
    return new ResponseResult<T>(
      false,
      code,
      message ?? defaultMessages[code],
      data === undefined ? null : data,
    );
  }
}
