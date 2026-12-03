import bcrypt from 'bcryptjs';
import { PublicUser, toPublicUser } from '../models/User';
import { userRepository } from '../repositories/userRepository';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';
import { logger } from '../utils/logger';
import { LoginInput, SignupInput, UpdateProfileInput } from '../validators/authValidators';

const SALT_ROUNDS = 10;

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export const authService = {
  async signup(input: SignupInput): Promise<AuthResult> {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw AppError.conflict('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
    const user = await userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });

    logger.info({ userId: user.id }, 'User registered');
    return { token: signToken({ userId: user.id, email: user.email }), user: toPublicUser(user) };
  },

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await userRepository.findByEmail(input.email);
    // Same message for unknown email and wrong password to avoid user enumeration.
    const passwordMatches = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
    if (!user || !passwordMatches) {
      logger.warn({ email: input.email }, 'Failed login attempt');
      throw AppError.unauthorized('Invalid email or password');
    }

    logger.info({ userId: user.id }, 'User logged in');
    return { token: signToken({ userId: user.id, email: user.email }), user: toPublicUser(user) };
  },

  async getProfile(userId: number): Promise<PublicUser> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound('User not found');
    }
    return toPublicUser(user);
  },

  async updateProfile(userId: number, input: UpdateProfileInput): Promise<PublicUser> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound('User not found');
    }
    const updated = await userRepository.updateName(user, input.name);
    logger.info({ userId }, 'User profile updated');
    return toPublicUser(updated);
  },
};
