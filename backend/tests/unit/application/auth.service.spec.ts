import 'reflect-metadata';
import { AuthService } from '../../../src/application/services/auth.service';
import { InMemoryUserRepository } from '../../../src/infrastructure/repositories/in-memory-user.repository';
import { JwtService } from '../../../src/infrastructure/services/jwt.service';
import { ConflictError, AuthenticationError } from '../../../src/shared/errors/app-error';

describe('AuthService (Unit)', () => {
  let authService: AuthService;
  let userRepo: InMemoryUserRepository;
  let jwtService: JwtService;

  beforeEach(() => {
    userRepo = new InMemoryUserRepository();
    jwtService = new JwtService();
    authService = new AuthService(userRepo, jwtService);
  });

  it('should register a new user with hashed password and tokens', async () => {
    const result = await authService.register({
      email: 'user@example.com',
      password: 'StrongPassword123!',
      name: 'Test User',
    });

    expect(result.user).toBeDefined();
    expect(result.user.email).toBe('user@example.com');
    expect(result.tokens.accessToken).toBeDefined();
    expect(result.tokens.refreshToken).toBeDefined();

    const savedUser = await userRepo.findByEmail('user@example.com');
    expect(savedUser).not.toBeNull();
    expect(savedUser?.passwordHash).not.toBe('StrongPassword123!');
  });

  it('should reject registration if email already exists', async () => {
    await authService.register({
      email: 'duplicate@example.com',
      password: 'StrongPassword123!',
      name: 'First User',
    });

    await expect(
      authService.register({
        email: 'duplicate@example.com',
        password: 'AnotherPassword123!',
        name: 'Second User',
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('should authenticate user with valid credentials', async () => {
    await authService.register({
      email: 'login@example.com',
      password: 'ValidPassword123!',
      name: 'Login User',
    });

    const loginResult = await authService.login({
      email: 'login@example.com',
      password: 'ValidPassword123!',
    });

    expect(loginResult.user.email).toBe('login@example.com');
    expect(loginResult.tokens.accessToken).toBeDefined();
  });

  it('should reject login with invalid password', async () => {
    await authService.register({
      email: 'login2@example.com',
      password: 'ValidPassword123!',
      name: 'Login User 2',
    });

    await expect(
      authService.login({
        email: 'login2@example.com',
        password: 'WrongPassword!',
      }),
    ).rejects.toThrow(AuthenticationError);
  });

  it('should rotate tokens on refresh token request', async () => {
    const regResult = await authService.register({
      email: 'refresh@example.com',
      password: 'ValidPassword123!',
      name: 'Refresh User',
    });

    const refreshed = await authService.refreshToken({
      refreshToken: regResult.tokens.refreshToken,
    });

    expect(refreshed.tokens.accessToken).toBeDefined();
    expect(refreshed.tokens.refreshToken).not.toBe(regResult.tokens.refreshToken);
  });
});
