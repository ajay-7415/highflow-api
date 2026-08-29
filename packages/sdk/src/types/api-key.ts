import { UserRole } from './auth';

export interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  role: UserRole;
  locationId?: string | null;
  createdBy: string;
  isRevoked: boolean;
  expiresAt?: string | null;
  lastUsedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  /**
   * The raw plain-text secret API key.
   * NOTE: This is returned only ONCE upon creation. Store it securely.
   */
  rawKey?: string;
}

export interface CreateApiKeyRequest {
  name: string;
  role?: UserRole;
  locationId?: string;
  expiresInDays?: number;
}
