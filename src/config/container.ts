import 'reflect-metadata';
import { container } from 'tsyringe';
import { InMemoryUserRepository } from '../infrastructure/repositories/in-memory-user.repository';
import { InMemoryApiKeyRepository } from '../infrastructure/repositories/in-memory-api-key.repository';
import { JwtService } from '../infrastructure/services/jwt.service';
import { AuthService } from '../application/services/auth.service';
import { ApiKeyService } from '../application/services/api-key.service';

// Register singletons
container.registerSingleton('IUserRepository', InMemoryUserRepository);
container.registerSingleton('IApiKeyRepository', InMemoryApiKeyRepository);
container.registerSingleton(JwtService, JwtService);
container.registerSingleton(AuthService, AuthService);
container.registerSingleton(ApiKeyService, ApiKeyService);

export { container };
