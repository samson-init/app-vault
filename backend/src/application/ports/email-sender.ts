export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

export interface EmailDeliveryReceipt {
  recipient: string;
}

export interface EmailSender {
  assertConfigured(): void;
  sendVerificationEmail(
    recipient: string,
    verificationUrl: string,
  ): Promise<EmailDeliveryReceipt>;
  sendInvitationEmail(
    recipient: string,
    projectName: string,
    role: string,
    registrationUrl: string,
  ): Promise<EmailDeliveryReceipt>;
  sendTestEmail(recipient: string): Promise<EmailDeliveryReceipt>;
}
