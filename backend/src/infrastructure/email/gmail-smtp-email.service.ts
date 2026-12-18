import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, {
  type SMTPSentMessageInfo,
  type SMTPTransportOptions,
  type Transporter,
} from 'nodemailer';
import type {
  EmailDeliveryReceipt,
  EmailSender,
} from '@/application/ports/email-sender';

@Injectable()
export class GmailSmtpEmailService implements EmailSender {
  private transporter:
    Transporter<SMTPSentMessageInfo, SMTPTransportOptions> | undefined;

  constructor(private readonly configService: ConfigService) {}

  assertConfigured(): void {
    this.getSettings();
  }

  async sendVerificationEmail(
    recipient: string,
    verificationUrl: string,
  ): Promise<EmailDeliveryReceipt> {
    const delivery = this.resolveRecipient(recipient);
    const htmlUrl = this.escapeHtml(verificationUrl);
    const html = `<p>Verify your Dev Vault email address to finish setting up your account.</p><p><a href="${htmlUrl}">Verify email address</a></p>`;
    const text = `Verify your Dev Vault email address to finish setting up your account:\n${verificationUrl}`;

    await this.send(
      delivery.recipient,
      'Verify your Dev Vault email address',
      html,
      text,
    );
    return delivery;
  }

  async sendInvitationEmail(
    recipient: string,
    projectName: string,
    role: string,
    registrationUrl: string,
  ): Promise<EmailDeliveryReceipt> {
    const delivery = this.resolveRecipient(recipient);
    const safeProjectName = this.escapeHtml(projectName);
    const safeRole = this.escapeHtml(role);
    const htmlUrl = this.escapeHtml(registrationUrl);
    const html = `<p>You have been invited to join the Dev Vault project <strong>${safeProjectName}</strong> as a ${safeRole}.</p><p><a href="${htmlUrl}">Accept invitation</a></p>`;
    const text = `You have been invited to join the Dev Vault project "${projectName}" as a ${role}.\nAccept invitation: ${registrationUrl}`;

    await this.send(
      delivery.recipient,
      `Invitation to ${projectName} on Dev Vault`,
      html,
      text,
    );
    return delivery;
  }

  async sendTestEmail(recipient: string): Promise<EmailDeliveryReceipt> {
    const delivery = this.resolveRecipient(recipient);
    await this.send(
      delivery.recipient,
      'Gmail SMTP configuration test',
      '<p>Gmail SMTP email delivery is configured.</p>',
      'Gmail SMTP email delivery is configured.',
    );
    return delivery;
  }

  private async send(
    recipient: string,
    subject: string,
    html: string,
    text: string,
  ): Promise<void> {
    const { user, appPassword, senderName } = this.getSettings();
    console.log(`Sending email to ${recipient} via Gmail SMTP as ${user}`);
    this.transporter ??= nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 15_000,
      auth: { user, pass: appPassword },
    });

    const result = await this.transporter.sendMail({
      from: { name: senderName, address: user },
      to: recipient,
      subject,
      html,
      text,
    });

    const accepted = result.accepted.some(
      (address) => address.toLowerCase() === recipient,
    );
    if (!accepted) {
      throw new Error('Gmail SMTP did not accept the email recipient.');
    }
  }

  private resolveRecipient(recipient: string): EmailDeliveryReceipt {
    const normalizedRecipient = recipient.trim().toLowerCase();
    if (!this.isValidEmail(normalizedRecipient)) {
      throw new Error('Email recipient must be a valid email address.');
    }

    return { recipient: normalizedRecipient };
  }

  private getSettings(): {
    user: string;
    appPassword: string;
    senderName: string;
  } {
    const user = this.configService
      .get<string>('GMAIL_USER')
      ?.trim()
      .toLowerCase();
    if (!user || !this.isValidEmail(user)) {
      throw new Error('GMAIL_USER must be a valid email address.');
    }

    const appPassword = this.configService
      .get<string>('GMAIL_APP_PASSWORD')
      ?.replace(/\s/g, '');
    if (!appPassword) {
      throw new Error('GMAIL_APP_PASSWORD must be configured to send email.');
    }

    const senderName =
      this.configService.get<string>('GMAIL_SENDER_NAME')?.trim() ||
      'Dev Vault';
    if (senderName.length > 70) {
      throw new Error('GMAIL_SENDER_NAME must be 70 characters or fewer.');
    }

    return { user, appPassword, senderName };
  }

  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return entities[character] ?? character;
    });
  }
}
