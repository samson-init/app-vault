import { Module } from '@nestjs/common';
import { EMAIL_SENDER } from '@/application/ports/email-sender';
import { GmailSmtpEmailService } from './gmail-smtp-email.service';

@Module({
  providers: [
    GmailSmtpEmailService,
    { provide: EMAIL_SENDER, useExisting: GmailSmtpEmailService },
  ],
  exports: [EMAIL_SENDER],
})
export class EmailModule {}
