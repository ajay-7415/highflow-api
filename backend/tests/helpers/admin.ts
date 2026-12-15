import { randomUUID } from 'node:crypto';
import { USER_ROLES } from '../../src/config/constants';
import { container } from '../../src/config/container';
import { User } from '../../src/domain/entities/user.entity';
import type { IUserRepository } from '../../src/domain/repositories/user.repository.interface';
import { CryptoUtils } from '../../src/shared/utils/crypto.utils';

export async function provisionTestAdmin(email: string, password: string): Promise<void> {
  const now = new Date();
  const repository = container.resolve<IUserRepository>('IUserRepository');
  await repository.save(new User({
    id: randomUUID(), email, passwordHash: await CryptoUtils.hashPassword(password),
    name: 'Test Administrator', role: USER_ROLES.ADMIN, isActive: true,
    createdAt: now, updatedAt: now,
  }));
}
