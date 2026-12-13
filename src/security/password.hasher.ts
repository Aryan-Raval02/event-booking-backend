import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * Handles password hashing and constant-time comparison using bcrypt.
 */
export class PasswordHasher {
  async hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, SALT_ROUNDS);
  }

  async verify(plainPassword: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, passwordHash);
  }
}
