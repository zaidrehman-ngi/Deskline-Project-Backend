import type { Request } from 'express';
import { Role } from '../generated/prisma/enums';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type AuthRequest = Request & { user: AuthUser };
