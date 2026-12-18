// Application response codes (not HTTP status codes).
// 1xx success | 6xx request/validation | 7xx auth | 8xx resource & business rules | 9xx system
export enum ResponseCode {
  // Success
  SUCCESS = 100,
  CREATED = 101,
  UPDATED = 102,
  DELETED = 103,

  // Request / validation
  BAD_REQUEST = 600,
  VALIDATION_FAILED = 601,
  MISSING_FIELD = 602,
  INVALID_FORMAT = 603,

  // Authentication / authorization
  UNAUTHORIZED = 700,
  INVALID_CREDENTIALS = 701,
  TOKEN_EXPIRED = 702,
  FORBIDDEN = 703,

  // Resources & business rules
  NOT_FOUND = 800,
  ALREADY_EXISTS = 801,
  CONFLICT = 802,
  OPERATION_NOT_ALLOWED = 803,
  AI_JOB_FAILED = 804,

  // System
  INTERNAL_ERROR = 900,
  DATABASE_ERROR = 901,
  SERVICE_UNAVAILABLE = 902,
}

export const httpStatusFor: Record<ResponseCode, number> = {
  [ResponseCode.SUCCESS]: 200,
  [ResponseCode.CREATED]: 201,
  [ResponseCode.UPDATED]: 200,
  [ResponseCode.DELETED]: 200,
  [ResponseCode.BAD_REQUEST]: 400,
  [ResponseCode.VALIDATION_FAILED]: 422,
  [ResponseCode.MISSING_FIELD]: 400,
  [ResponseCode.INVALID_FORMAT]: 400,
  [ResponseCode.UNAUTHORIZED]: 401,
  [ResponseCode.INVALID_CREDENTIALS]: 401,
  [ResponseCode.TOKEN_EXPIRED]: 401,
  [ResponseCode.FORBIDDEN]: 403,
  [ResponseCode.NOT_FOUND]: 404,
  [ResponseCode.ALREADY_EXISTS]: 409,
  [ResponseCode.CONFLICT]: 409,
  [ResponseCode.OPERATION_NOT_ALLOWED]: 403,
  [ResponseCode.AI_JOB_FAILED]: 500,
  [ResponseCode.INTERNAL_ERROR]: 500,
  [ResponseCode.DATABASE_ERROR]: 500,
  [ResponseCode.SERVICE_UNAVAILABLE]: 503,
};
