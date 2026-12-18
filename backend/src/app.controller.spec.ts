import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  describe('capabilities', () => {
    it('marks configured email delivery as available', () => {
      const response = appController.getCapabilities();

      expect(response.data?.mode).toBe('postgres-backed');
      expect(response.data?.features).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: 'accounts', status: 'available' }),
          expect.objectContaining({
            id: 'encrypted-vault-storage',
            status: 'available',
          }),
          expect.objectContaining({ id: 'sharing', status: 'coming-soon' }),
          expect.objectContaining({
            id: 'email',
            status: 'available',
            summary: expect.stringContaining('Gmail SMTP'),
            manualSetup: expect.arrayContaining([
              'Gmail account with 2-Step Verification enabled',
            ]),
          }),
        ]),
      );
    });
  });
});
