import { Injectable } from '@nestjs/common';
import { ResponseResult } from '@/application/response/response-result';

@Injectable()
export class AppService {
  getCapabilities() {
    return ResponseResult.success({
      mode: 'postgres-backed',
      features: [
        {
          id: 'accounts',
          title: 'Account registration and sign-in',
          summary: 'Create a database-backed account and use a signed session.',
          status: 'available',
          manualSetup: [],
        },
        {
          id: 'encrypted-vault-storage',
          title: 'Encrypted cloud vault storage',
          summary:
            'Store client-encrypted vault snapshots in PostgreSQL for cloud and hybrid modes.',
          status: 'available',
          manualSetup: [],
        },
        {
          id: 'workspace-member-counts',
          title: 'Workspace member and invitation counts',
          summary:
            'Track joined members and outstanding workspace invitations.',
          status: 'available',
          manualSetup: [],
        },
        {
          id: 'email',
          title: 'Verification and invitation email delivery',
          summary:
            'Deliver verification and invitation links through Gmail SMTP.',
          status: 'available',
          manualSetup: [
            'Gmail account with 2-Step Verification enabled',
            'Gmail app password configured for SMTP authentication',
          ],
        },
        {
          id: 'sharing',
          title: 'Encrypted project-level sharing',
          summary:
            'Grant scoped viewer or editor access to individual encrypted projects.',
          status: 'coming-soon',
          manualSetup: [
            'Per-project encryption keys and public-key exchange',
            'Access control and revocation workflow',
          ],
        },
        {
          id: 'totp',
          title: 'Authenticator app (TOTP)',
          summary: 'Add a second factor and recovery codes to remote accounts.',
          status: 'coming-soon',
          manualSetup: [
            'Server-side encrypted TOTP secret storage',
            'Recovery-code delivery and rotation',
          ],
        },
      ],
    } as const);
  }
}
