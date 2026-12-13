import { JwtService } from '../../../security/jwt.service';
import { PasswordHasher } from '../../../security/password.hasher';
import { NotFoundException } from '../../../exception/not-found.exception';
import { LoginDto, RegisterDto } from '../dto/auth.dto';
import { PublicUser, toPublicUser } from '../entities/user.entity';
import { UserRole } from '../enums/user-role.enum';
import {
  EmailAlreadyExistsException,
  InvalidCredentialsException,
} from '../exception/auth.exception';
import { IUserRepository } from '../repository/user.repository';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

/**
 * Coordinates user registration, credential login, and session profile lookup.
 */
export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher = new PasswordHasher(),
    private readonly jwtService: JwtService = new JwtService(),
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const existing = await this.userRepository.findByEmail(dto.email);
    if (existing) {
      throw new EmailAlreadyExistsException(dto.email);
    }

    const passwordHash = await this.passwordHasher.hash(dto.password);
    // Always enforce standard USER role on public registration to prevent privilege escalation.
    const user = await this.userRepository.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
      role: UserRole.USER,
    });

    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: toPublicUser(user),
      token,
    };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user) {
      throw new InvalidCredentialsException();
    }

    const isPasswordValid = await this.passwordHasher.verify(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new InvalidCredentialsException();
    }

    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: toPublicUser(user),
      token,
    };
  }

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User account not found');
    }
    return toPublicUser(user);
  }
}
