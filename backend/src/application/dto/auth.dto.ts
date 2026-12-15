import { UserRole } from '../../domain/entities/user.entity';

export interface RegisterDto {
  email: string;
  password: string;
  name: string;
  role?: Exclude<UserRole, 'ADMIN'>;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface AuthResponseDto {
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    isActive: boolean;
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: string;
  };
}
