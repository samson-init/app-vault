import { Injectable } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import {
  VAULT_REPOSITORY,
  type VaultRepository,
} from '@/application/ports/vault.repository';
import {
  WORKSPACE_REPOSITORY,
  type WorkspaceRepository,
} from '@/application/ports/workspace.repository';
import { ResponseCode } from '@/application/response/response-code';
import { ResponseResult } from '@/application/response/response-result';
import {
  EncryptedVaultEnvelope,
  ProjectVaultCollection,
} from '@/domain/entities/vault.entity';

function isEnvelope(value: unknown): value is EncryptedVaultEnvelope {
  if (typeof value !== 'object' || value === null) return false;
  const envelope = value as Record<string, unknown>;
  return (
    typeof envelope.salt === 'string' &&
    envelope.salt.length <= 256 &&
    typeof envelope.iv === 'string' &&
    envelope.iv.length <= 256 &&
    typeof envelope.ciphertext === 'string' &&
    envelope.ciphertext.length > 0 &&
    envelope.ciphertext.length <= 20_000_000
  );
}

type VaultEnvelopeResult = {
  envelope: EncryptedVaultEnvelope | ProjectVaultCollection | null;
  updatedAt: Date | null;
};

type ProjectVaultsResult = {
  projects: Array<
    {
      projectId: string;
      shared?: boolean;
    } & ProjectVaultCollection['projects'][string]
  >;
  legacyEnvelope: EncryptedVaultEnvelope | ProjectVaultCollection | null;
};

@Injectable()
export class VaultService {
  constructor(
    @Inject(VAULT_REPOSITORY) private readonly vaults: VaultRepository,
    @Inject(WORKSPACE_REPOSITORY) private readonly workspaces: WorkspaceRepository,
  ) {}

  async getEnvelope(
    userId: string,
  ): Promise<ResponseResult<VaultEnvelopeResult>> {
    const user = await this.vaults.findUserById(userId);
    if (!user) {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'Account no longer exists.',
      );
    }
    if (user.storageMode === 'local') {
      return ResponseResult.failed(
        ResponseCode.FORBIDDEN,
        'This account stores its vault locally.',
      );
    }
    const record = await this.vaults.findByUserId(userId);
    return ResponseResult.success({
      envelope: record?.envelope ?? null,
      updatedAt: record?.updatedAt ?? null,
    });
  }

  async saveEnvelope(
    userId: string,
    value: unknown,
  ): Promise<ResponseResult<{ updatedAt: Date }>> {
    const user = await this.vaults.findUserById(userId);
    if (!user) {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'Account no longer exists.',
      );
    }
    if (user.storageMode === 'local') {
      return ResponseResult.failed(
        ResponseCode.FORBIDDEN,
        'This account stores its vault locally.',
      );
    }
    if (!isEnvelope(value)) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'An encrypted vault envelope is required.',
      );
    }
    const saved = await this.vaults.save(userId, value);
    return ResponseResult.success(
      { updatedAt: saved.updatedAt },
      undefined,
      ResponseCode.UPDATED,
    );
  }

  async getProjectEnvelopes(
    userId: string,
  ): Promise<ResponseResult<ProjectVaultsResult>> {
    const user = await this.vaults.findUserById(userId);
    if (!user) {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'Account no longer exists.',
      );
    }
    const record = await this.vaults.findByUserId(userId);
    const sharedProjects = await this.workspaces.listSharedProjects(userId);
    const stored = record?.envelope as
      Partial<ProjectVaultCollection> | undefined;
    if (
      stored?.version === 2 &&
      stored.projects &&
      typeof stored.projects === 'object'
    ) {
      return ResponseResult.success({
        projects: [
          ...Object.entries(stored.projects).map(
            ([projectId, project]) => ({
              projectId,
              ...project,
            }),
          ),
          ...sharedProjects.map((project) => ({
            projectId: project.id,
            shared: true,
            storageMode: project.storageMode,
            envelope: project.envelope,
            updatedAt: project.updatedAt.toISOString(),
          })),
        ],
        legacyEnvelope: stored.legacyEnvelope ?? null,
      });
    }
    return ResponseResult.success({
      projects: sharedProjects.map((project) => ({
        projectId: project.id,
        shared: true,
        storageMode: project.storageMode,
        envelope: project.envelope,
        updatedAt: project.updatedAt.toISOString(),
      })),
      legacyEnvelope: record?.envelope ?? null,
    });
  }

  async saveProjectEnvelope(
    userId: string,
    projectId: string,
    storageMode: string,
    value: unknown,
  ): Promise<ResponseResult<{ updatedAt: Date }>> {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        projectId,
      )
    ) {
      return ResponseResult.failed(
        ResponseCode.INVALID_FORMAT,
        'A valid project ID is required.',
      );
    }
    if (storageMode !== 'cloud' && storageMode !== 'hybrid') {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'Only cloud-backed projects can be synchronized.',
      );
    }
    if (!isEnvelope(value)) {
      return ResponseResult.failed(
        ResponseCode.VALIDATION_FAILED,
        'An encrypted project envelope is required.',
      );
    }
    const user = await this.vaults.findUserById(userId);
    if (!user) {
      return ResponseResult.failed(
        ResponseCode.NOT_FOUND,
        'Account no longer exists.',
      );
    }
    const sharedSave = await this.workspaces.saveSharedProjectEnvelope(
      projectId,
      userId,
      value,
    );
    if (sharedSave === 'saved') {
      return ResponseResult.success(
        { updatedAt: new Date() },
        undefined,
        ResponseCode.UPDATED,
      );
    }
    if (sharedSave === 'forbidden') {
      return ResponseResult.failed(
        ResponseCode.FORBIDDEN,
        'You do not have access to this shared project.',
      );
    }
    const existing = await this.vaults.findByUserId(userId);
    const current = existing?.envelope as
      Partial<ProjectVaultCollection> | undefined;
    const hasExistingProject =
      current?.version === 2 &&
      current.projects &&
      Object.prototype.hasOwnProperty.call(current.projects, projectId);
    const membership = await this.workspaces.findPrimaryMembership(userId);
    if (
      !hasExistingProject &&
      user.systemRole !== 'system_admin' &&
      membership?.role !== 'owner' &&
      membership?.role !== 'admin'
    ) {
      return ResponseResult.failed(
        ResponseCode.FORBIDDEN,
        'Only workspace administrators can create projects.',
      );
    }
    const projects =
      current?.version === 2 &&
      current.projects &&
      typeof current.projects === 'object'
        ? current.projects
        : {};
    const collection: ProjectVaultCollection = {
      version: 2,
      ...(!current?.version && existing
        ? { legacyEnvelope: existing.envelope as EncryptedVaultEnvelope }
        : current?.legacyEnvelope
          ? { legacyEnvelope: current.legacyEnvelope }
          : {}),
      projects: {
        ...projects,
        [projectId]: {
          storageMode,
          envelope: value,
          updatedAt: new Date().toISOString(),
        },
      },
    };
    const saved = await this.vaults.save(userId, collection);
    return ResponseResult.success(
      { updatedAt: saved.updatedAt },
      undefined,
      ResponseCode.UPDATED,
    );
  }
}
