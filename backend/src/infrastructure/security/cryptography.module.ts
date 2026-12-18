import { Module } from '@nestjs/common';
import { CRYPTOGRAPHY } from '@/config/constant';
import { CryptographyAdapter } from './cryptography.adapter';

@Module({
  providers: [
    CryptographyAdapter,
    { provide: CRYPTOGRAPHY, useExisting: CryptographyAdapter },
  ],
  exports: [CRYPTOGRAPHY],
})
export class CryptographyModule {}
