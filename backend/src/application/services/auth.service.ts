import { injectable, inject } from 'tsyringe';
import crypto from 'crypto';
import { IUserRepository } from '../../domain/repositories/user.repository.interface';
import { User } from '../../domain/entities/user.entity';
import { JwtService } from '../../infrastructure/services/jwt.service';
import { CryptoUtils } from '../../shared/utils/crypto.utils';
import { ConflictError, AuthenticationError, NotFoundError } from '../../shared/errors/app-error';
import { RegisterDto, LoginDto, RefreshTokenDto, AuthResponseDto } from '../dto/auth.dto';
import { USER_ROLES } from '../../config/constants';

@injectable()
export class AuthService {
  constructor(
    @inject('IUserRepository') private readonly userRepository: IUserRepository,
    @inject(JwtService) private readonly jwtService: JwtService,
  ) {}

  public async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existingUser = await this.userRepository.findByEmail(dto.email);
    if (existingUser) {
      throw new ConflictError('A user with this email address already exists');
    }

    const passwordHash = await CryptoUtils.hashPassword(dto.password);
    const userId = crypto.randomUUID();

    const user = new User({
      id: userId,
      email: dto.email.toLowerCase().trim(),
      passwordHash,
      name: dto.name.trim(),
      role: dto.role === USER_ROLES.VIEWER ? USER_ROLES.VIEWER : USER_ROLES.OPERATOR,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const tokens = this.jwtService.generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const refreshHash = crypto.createHash('sha256').update(tokens.refreshToken).digest('hex');
    user.updateRefreshToken(refreshHash);

    if (!(await this.userRepository.create(user))) {
      throw new ConflictError('A user with this email address already exists');
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
      },
      tokens,
    };
  }

  public async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user || !user.isActive) {
      throw new AuthenticationError('Invalid email or password credentials');
    }

    const isPasswordValid = await CryptoUtils.comparePassword(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid email or password credentials');
    }

    const tokens = this.jwtService.generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const refreshHash = crypto.createHash('sha256').update(tokens.refreshToken).digest('hex');
    user.updateRefreshToken(refreshHash);
    await this.userRepository.update(user);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
      },
      tokens,
    };
  }

  public async refreshToken(dto: RefreshTokenDto): Promise<AuthResponseDto> {
    const { userId } = this.jwtService.verifyRefreshToken(dto.refreshToken);
    const user = await this.userRepository.findById(userId);

    if (!user || !user.isActive) {
      throw new AuthenticationError('User account not found or disabled');
    }

    const refreshHash = crypto.createHash('sha256').update(dto.refreshToken).digest('hex');
    if (user.refreshTokenHash !== refreshHash) {
      throw new AuthenticationError('Invalid or revoked refresh token');
    }

    const tokens = this.jwtService.generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const newRefreshHash = crypto.createHash('sha256').update(tokens.refreshToken).digest('hex');
    user.updateRefreshToken(newRefreshHash);
    await this.userRepository.update(user);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
      },
      tokens,
    };
  }

  public async getProfile(userId: string): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User');
    }
    return user;
  }
}
