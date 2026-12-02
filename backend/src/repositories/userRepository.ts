import { User } from '../models/User';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
}

/** Data access layer for users. All DB access for users goes through here. */
export const userRepository = {
  async findByEmail(email: string): Promise<User | null> {
    return User.findOne({ where: { email: email.toLowerCase() } });
  },

  async findById(id: number): Promise<User | null> {
    return User.findByPk(id);
  },

  async create(input: CreateUserInput): Promise<User> {
    return User.create({ ...input, email: input.email.toLowerCase() });
  },

  async updateName(user: User, name: string): Promise<User> {
    user.name = name;
    return user.save();
  },
};
