import { seedDatabase } from '../../../src/scripts/seed';

describe('Database Seed Script (Unit)', () => {
  it('should populate sample users, GHL locations, routes, and DLQ entries', async () => {
    const stats = await seedDatabase();
    expect(stats.usersCount).toBeGreaterThan(0);
    expect(stats.locationsCount).toBe(3);
    expect(stats.routesCount).toBe(4);
    expect(stats.dlqCount).toBe(1);
  });
});
