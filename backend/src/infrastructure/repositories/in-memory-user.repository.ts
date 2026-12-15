import { injectable } from 'tsyringe';
import { IUserRepository } from '../../domain/repositories/user.repository.interface';
import { User } from '../../domain/entities/user.entity';

@injectable()
export class InMemoryUserRepository implements IUserRepository {
  private users: Map<string, User> = new Map();

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.findMatchingEmail(email);
  }

  async create(user: User): Promise<boolean> {
    if (this.users.has(user.id) || this.findMatchingEmail(user.email)) {
      return false;
    }
    this.users.set(user.id, user);
    return true;
  }

  private findMatchingEmail(email: string): User | null {
    const normalizedEmail = email.toLowerCase().trim();
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === normalizedEmail) {
        return user;
      }
    }
    return null;
  }

  async save(user: User): Promise<User> {
    this.users.set(user.id, user);
    return user;
  }

  async update(user: User): Promise<User> {
    this.users.set(user.id, user);
    return user;
  }

  async count(): Promise<number> {
    return this.users.size;
  }

  public clear(): void {
    this.users.clear();
  }
}
