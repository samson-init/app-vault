type MockEmailPayload = {
  from: { name: string; address: string };
  to: string;
  subject: string;
  html: string;
  text: string;
};

type MockEmailResult = {
  accepted: Array<string | { address: string }>;
  rejected: Array<string | { address: string }>;
  messageId?: string;
};

const mockSendMail = jest.fn<Promise<MockEmailResult>, [MockEmailPayload]>();
const mockCreateTransport = jest.fn(() => ({ sendMail: mockSendMail }));

jest.mock('nodemailer', () => ({
  __esModule: true,
  default: { createTransport: mockCreateTransport },
}));

jest.mock('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

import { ConfigService } from '@nestjs/config';
import { GmailSmtpEmailService } from './gmail-smtp-email.service';

function createConfig(values: Record<string, string | undefined>) {
  return {
    get: (key: string) => values[key],
  } as ConfigService;
}

describe('GmailSmtpEmailService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSendMail.mockResolvedValue({
      accepted: ['user@example.com'],
      rejected: [],
      messageId: 'email-id',
    });
  });

  it('sends verification email through Gmail SMTP with an app password', async () => {
    const service = new GmailSmtpEmailService(
      createConfig({
        GMAIL_USER: 'Notifications@Gmail.com',
        GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop',
      }),
    );

    const delivery = await service.sendVerificationEmail(
      'User@Example.com',
      'http://localhost:5173/verify-email?token=token',
    );

    expect(delivery).toEqual({ recipient: 'user@example.com' });
    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: { user: 'notifications@gmail.com', pass: 'abcdefghijklmnop' },
      }),
    );
    expect(mockSendMail.mock.calls[0]?.[0]).toMatchObject({
      from: { name: 'Dev Vault', address: 'notifications@gmail.com' },
      to: 'user@example.com',
    });
    expect(mockSendMail.mock.calls[0]?.[0].html).toContain(
      'http://localhost:5173/verify-email',
    );
  });

  it('sends invitation HTML with escaped project names', async () => {
    const service = new GmailSmtpEmailService(
      createConfig({
        GMAIL_USER: 'notifications@gmail.com',
        GMAIL_APP_PASSWORD: 'app-password',
      }),
    );

    const delivery = await service.sendInvitationEmail(
      'User@Example.com',
      '<Project>',
      'developer',
      'https://app.example.com/register?invite=token',
    );

    expect(delivery).toEqual({ recipient: 'user@example.com' });
    expect(mockSendMail.mock.calls[0]?.[0].html).toContain('&lt;Project&gt;');
  });

  it('requires a Gmail account and app password before use', () => {
    const service = new GmailSmtpEmailService(
      createConfig({ GMAIL_USER: 'notifications@gmail.com' }),
    );

    expect(() => service.assertConfigured()).toThrow(
      'GMAIL_APP_PASSWORD must be configured to send email.',
    );
  });

  it('surfaces SMTP errors', async () => {
    mockSendMail.mockRejectedValue(new Error('Authentication failed'));
    const service = new GmailSmtpEmailService(
      createConfig({
        GMAIL_USER: 'notifications@gmail.com',
        GMAIL_APP_PASSWORD: 'app-password',
      }),
    );

    await expect(service.sendTestEmail('account@example.com')).rejects.toThrow(
      'Authentication failed',
    );
  });

  it('fails when Gmail does not accept the recipient', async () => {
    mockSendMail.mockResolvedValue({
      accepted: [],
      rejected: ['user@example.com'],
    });
    const service = new GmailSmtpEmailService(
      createConfig({
        GMAIL_USER: 'notifications@gmail.com',
        GMAIL_APP_PASSWORD: 'app-password',
      }),
    );

    await expect(service.sendTestEmail('user@example.com')).rejects.toThrow(
      'Gmail SMTP did not accept the email recipient.',
    );
  });
});
