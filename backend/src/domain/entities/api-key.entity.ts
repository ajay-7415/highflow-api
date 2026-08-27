import { USER_ROLES } from '../../config/constants';
import { UserRole } from './user.entity';

export interface ApiKeyProps {
  id: string;
  name: string;
  keyHash: string;
  keyPrefix: string;
  role: UserRole;
  locationId?: string | null;
  createdBy: string;
  expiresAt?: Date | null;
  lastUsedAt?: Date | null;
  isRevoked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class ApiKey {
  constructor(private readonly props: ApiKeyProps) {}

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get keyHash(): string {
    return this.props.keyHash;
  }

  get keyPrefix(): string {
    return this.props.keyPrefix;
  }

  get role(): UserRole {
    return this.props.role;
  }

  get locationId(): string | null | undefined {
    return this.props.locationId;
  }

  get createdBy(): string {
    return this.props.createdBy;
  }

  get expiresAt(): Date | null | undefined {
    return this.props.expiresAt;
  }

  get lastUsedAt(): Date | null | undefined {
    return this.props.lastUsedAt;
  }

  get isRevoked(): boolean {
    return this.props.isRevoked;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public revoke(): void {
    this.props.isRevoked = true;
    this.props.updatedAt = new Date();
  }

  public recordUsage(): void {
    this.props.lastUsedAt = new Date();
    this.props.updatedAt = new Date();
  }

  public isValid(): boolean {
    if (this.props.isRevoked) return false;
    if (this.props.expiresAt && this.props.expiresAt < new Date()) return false;
    return true;
  }

  public toJSON() {
    return {
      id: this.id,
      name: this.name,
      keyPrefix: this.keyPrefix,
      role: this.role,
      locationId: this.locationId,
      createdBy: this.createdBy,
      isRevoked: this.isRevoked,
      expiresAt: this.expiresAt ? this.expiresAt.toISOString() : null,
      lastUsedAt: this.lastUsedAt ? this.lastUsedAt.toISOString() : null,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
