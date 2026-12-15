import { seedDatabase } from '../../../src/scripts/seed';
import { container } from '../../../src/config/container';
import { envConfig } from '../../../src/config/env.config';
import { InMemoryUserRepository } from '../../../src/infrastructure/repositories/in-memory-user.repository';

describe('Database Seed Script (Unit)', () => {
  const userRepo = container.resolve<InMemoryUserRepository>('IUserRepository');

  beforeEach(() => userRepo.clear());
  afterEach(() => jest.restoreAllMocks());

  it('should populate sample users, GHL locations, routes, and DLQ entries', async () => {
    const stats = await seedDatabase();
    expect(stats.usersCount).toBeGreaterThan(0);
    expect(stats.locationsCount).toBe(3);
    expect(stats.routesCount).toBe(4);
    expect(stats.dlqCount).toBe(1);
  });

  it('preserves the existing demo user when seeding is repeated', async () => {
    await seedDatabase();
    const demoUser = await userRepo.findById('usr_admin_demo');
    demoUser!.updateRefreshToken('existing-refresh-token-hash');
    await userRepo.update(demoUser!);

    await expect(seedDatabase()).resolves.toMatchObject({ usersCount: 0 });
    const afterReseed = await userRepo.findById('usr_admin_demo');
    expect(afterReseed?.passwordHash).toBe(demoUser?.passwordHash);
    expect(afterReseed?.refreshTokenHash).toBe('existing-refresh-token-hash');
  });

  it('refuses demo seeding before resolving any repositories in Postgres mode', async () => {
    jest.replaceProperty(envConfig, 'DATABASE_URL', 'postgres://localhost/highflow');
    const resolve = jest.spyOn(container, 'resolve');

    await expect(seedDatabase()).rejects.toThrow('Demo seeding requires in-memory mode');
    expect(resolve).not.toHaveBeenCalled();
  });
});
