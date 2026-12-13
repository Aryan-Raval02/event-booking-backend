import { PrismaClient } from '@prisma/client';
import { prisma } from '../../../config/database.config';
import { UserEntity } from '../entities/user.entity';
import { UserRole } from '../enums/user-role.enum';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<UserEntity | null>;
  findById(id: string): Promise<UserEntity | null>;
  create(input: CreateUserInput): Promise<UserEntity>;
}

/**
 * Prisma-backed repository for user account persistence.
 */
export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  async findByEmail(email: string): Promise<UserEntity | null> {
    const user = await this.db.user.findUnique({ where: { email } });
    return user ? this.mapRecord(user) : null;
  }

  async findById(id: string): Promise<UserEntity | null> {
    const user = await this.db.user.findUnique({ where: { id } });
    return user ? this.mapRecord(user) : null;
  }

  async create(input: CreateUserInput): Promise<UserEntity> {
    const user = await this.db.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role,
      },
    });
    return this.mapRecord(user);
  }

  private mapRecord(record: {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
  }): UserEntity {
    return {
      ...record,
      role: record.role as UserRole,
    };
  }
}
