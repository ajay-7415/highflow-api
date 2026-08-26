import { UserRole } from '../../domain/entities/user.entity';

export interface CreateApiKeyDto {
  name: string;
  role?: UserRole;
  locationId?: string;
  expiresInDays?: number;
}

export interface ApiKeyResponseDto {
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
  rawKey?: string; // Only returned once on creation
}
