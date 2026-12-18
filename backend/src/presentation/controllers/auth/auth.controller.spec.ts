import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

jest.mock('@/application/usecase/auth/auth.service', () => ({
  AuthService: class AuthService {},
}));
jest.mock('@/application/usecase/admin/admin.service', () => ({
  AdminService: class AdminService {},
}));
jest.mock('@/presentation/guards/auth.guard', () => ({
  AuthGuard: class AuthGuard {
    canActivate() {
      return true;
    }
  },
}));
jest.mock('@nestjs/swagger', () => ({
  ApiBearerAuth: () => () => undefined,
  ApiBody: () => () => undefined,
  ApiOperation: () => () => undefined,
  ApiTags: () => () => undefined,
}));

import { AuthService } from '@/application/usecase/auth/auth.service';
import { AdminService } from '@/application/usecase/admin/admin.service';
import { AuthController } from './auth.controller';
import { ApiExceptionFilter } from '@/presentation/http/api-exception.filter';
import { ApiResultInterceptor } from '@/presentation/http/api-result.interceptor';
import { ResponseCode } from '@/application/response/response-code';
import { ResponseResult } from '@/application/response/response-result';

describe('AuthController login', () => {
  let app: INestApplication<App>;
  const authService = {
    login: jest.fn().mockResolvedValue(
      ResponseResult.success({
        accessToken: 'token',
        user: { id: 'user-id' },
      }),
    ),
  };
  const adminService = { recordLogin: jest.fn().mockResolvedValue(undefined) };

  beforeEach(async () => {
    authService.login.mockClear();
    adminService.recordLogin.mockClear();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: AdminService, useValue: adminService },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalInterceptors(new ApiResultInterceptor());
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns a validation result when the request body is missing', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .expect(400);

    const responseBody = response.body as {
      isSuccess: boolean;
      code: number;
      message: string;
      data: unknown;
    };
    expect(responseBody).toMatchObject({
      isSuccess: false,
      code: ResponseCode.BAD_REQUEST,
      data: null,
    });
    expect(responseBody.message).toContain('email');
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('wraps valid login responses in the standard result envelope', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'person@example.com', password: 'valid-password' })
      .expect(200);

    expect(response.body).toEqual(
      ResponseResult.success({
        accessToken: 'token',
        user: { id: 'user-id' },
      }),
    );
    expect(authService.login).toHaveBeenCalledWith({
      email: 'person@example.com',
      password: 'valid-password',
    });
    expect(adminService.recordLogin).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-id',
        successful: true,
        device: 'Unknown device',
      }),
    );
  });
});
