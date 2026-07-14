import bcrypt from 'bcryptjs';
import { userRepository } from '../repositories/user.repository';
import { signToken } from '../middleware/auth';
import { ConflictError, AuthenticationError } from '../utils/errors';
import { RegisterInput, LoginInput } from '../validations/auth.validation';
import { logger } from '../utils/logger';

const SALT_ROUNDS = 10;

function sanitizeUser(user: { id: string; name: string; email: string; createdAt: Date }) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);
    const user = await userRepository.create({
      name: input.name,
      email: input.email,
      password: hashedPassword,
    });

    const token = signToken({ userId: user.id, email: user.email });
    logger.info(`New user registered: ${user.email}`);

    return { user: sanitizeUser(user), token };
  },

  async login(input: LoginInput) {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.password);
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid email or password');
    }

    const token = signToken({ userId: user.id, email: user.email });
    logger.info(`User logged in: ${user.email}`);

    return { user: sanitizeUser(user), token };
  },

  async getProfile(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AuthenticationError('User not found');
    }
    return sanitizeUser(user);
  },
};
