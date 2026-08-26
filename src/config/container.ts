import 'reflect-metadata';
import { container } from 'tsyringe';
import { InMemoryUserRepository } from '../infrastructure/repositories/in-memory-user.repository';
import { InMemoryApiKeyRepository } from '../infrastructure/repositories/in-memory-api-key.repository';
import { InMemoryGhlLocationRepository } from '../infrastructure/repositories/in-memory-ghl-location.repository';
import { MockGhlClient } from '../infrastructure/adapters/mock-ghl.client';
import { JwtService } from '../infrastructure/services/jwt.service';
import { AuthService } from '../application/services/auth.service';
import { ApiKeyService } from '../application/services/api-key.service';
import { GhlLocationService } from '../application/services/ghl-location.service';

// Repositories
container.registerSingleton('IUserRepository', InMemoryUserRepository);
container.registerSingleton('IApiKeyRepository', InMemoryApiKeyRepository);
container.registerSingleton('IGhlLocationRepository', InMemoryGhlLocationRepository);

// Adapters
container.registerSingleton('IGhlClient', MockGhlClient);

// Services
container.registerSingleton(JwtService, JwtService);
container.registerSingleton(AuthService, AuthService);
container.registerSingleton(ApiKeyService, ApiKeyService);
container.registerSingleton(GhlLocationService, GhlLocationService);

export { container };
