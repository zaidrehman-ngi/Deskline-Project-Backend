import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let usersService: { findByEmail: jest.Mock; create: jest.Mock };
  let jwtService: { signAsync: jest.Mock };
  let service: AuthService;

  beforeEach(() => {
    usersService = { findByEmail: jest.fn(), create: jest.fn() };
    jwtService = { signAsync: jest.fn().mockResolvedValue('signed-token') };
    service = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
    );
  });

  describe('register', () => {
    it('refuses an email that is already registered', async () => {
      usersService.findByEmail.mockResolvedValue({ id: 'user-1' });

      await expect(
        service.register({
          name: 'Usman',
          email: 'usman@deskline.test',
          password: 'Password123!',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(usersService.create).not.toHaveBeenCalled();
    });

    it('stores a hashed password and a lowercase email', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await service.register({
        name: 'Usman',
        email: 'Usman@Deskline.TEST',
        password: 'Password123!',
      });

      const saved = usersService.create.mock.calls[0][0];
      expect(saved.email).toBe('usman@deskline.test');
      expect(saved.password).not.toBe('Password123!');
      await expect(
        bcrypt.compare('Password123!', saved.password),
      ).resolves.toBe(true);
    });
  });

  describe('login', () => {
    it('refuses a wrong password without saying which part was wrong', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 'user-1',
        password: await bcrypt.hash('Password123!', 4),
      });

      await expect(
        service.login({ email: 'usman@deskline.test', password: 'wrong' }),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('returns a token and never the password', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 'user-1',
        name: 'Usman',
        email: 'usman@deskline.test',
        role: 'REQUESTER',
        password: await bcrypt.hash('Password123!', 4),
      });

      const result = await service.login({
        email: 'usman@deskline.test',
        password: 'Password123!',
      });

      expect(result.accessToken).toBe('signed-token');
      expect(result.user).not.toHaveProperty('password');
      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: 'user-1',
        role: 'REQUESTER',
      });
    });
  });
});
