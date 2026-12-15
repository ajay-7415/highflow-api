import { User } from '../entities/user.entity';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  /** Inserts a new user and returns false if the id or email is already taken. */
  create(user: User): Promise<boolean>;
  save(user: User): Promise<User>;
  update(user: User): Promise<User>;
  count(): Promise<number>;
}
