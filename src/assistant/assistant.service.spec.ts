import {
  GatewayTimeoutException,
  HttpStatus,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { ApiError } from '@google/genai';
import type { AuthUser } from '../auth/auth-user';
import type { PrismaService } from '../prisma/prisma.service';
import { AssistantService } from './assistant.service';

const user: AuthUser = {
  id: 'requester-1',
  name: 'Usman',
  email: 'usman@deskline.test',
  role: 'REQUESTER',
};

const config = {
  getOrThrow: (key: string) =>
    ({
      GEMINI_API_KEY: 'test-key',
      GEMINI_MODEL: 'test-model',
      GEMINI_TIMEOUT_MS: '1000',
      GEMINI_MAX_OUTPUT_TOKENS: '100',
    })[key],
};

const printerTicket = {
  title: 'Printer driver needs admin rights',
  description: 'Cannot install the label printer driver',
  status: 'OPEN',
  priority: 'LOW',
  createdAt: new Date('2026-12-01'),
  category: { name: 'Software' },
  requester: { name: 'Usman' },
  assignee: null,
  comments: [],
};

describe('AssistantService', () => {
  let prisma: { ticket: { findMany: jest.Mock; findUnique: jest.Mock } };
  let service: AssistantService;
  let generateContent: jest.SpyInstance;

  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  afterAll(() => {
    Logger.overrideLogger(true);
  });

  beforeEach(() => {
    prisma = { ticket: { findMany: jest.fn(), findUnique: jest.fn() } };
    service = new AssistantService(
      config as unknown as ConfigService,
      prisma as unknown as PrismaService,
    );
    generateContent = jest
      .spyOn(service['ai'].models, 'generateContent')
      .mockResolvedValue({
        text: 'You have one open ticket.',
        usageMetadata: {},
        candidates: [],
      } as never);
  });

  describe('ask', () => {
    it("loads only the signed-in user's tickets, whatever the question says", async () => {
      prisma.ticket.findMany.mockResolvedValue([printerTicket]);

      await service.ask("Show me Ayesha's tickets", user);

      const { where } = prisma.ticket.findMany.mock.calls[0][0];
      expect(where).toEqual({
        OR: [{ requesterId: user.id }, { assigneeId: user.id }],
      });
    });

    it('passes the tickets to the model and returns its answer', async () => {
      prisma.ticket.findMany.mockResolvedValue([printerTicket]);

      const result = await service.ask('What is still open for me?', user);

      const { contents } = generateContent.mock.calls[0][0];
      expect(contents).toContain('Printer driver needs admin rights');
      expect(contents).toContain('Question: What is still open for me?');
      expect(result).toEqual({ answer: 'You have one open ticket.' });
    });

    it('answers 504 when the model is too slow', async () => {
      prisma.ticket.findMany.mockResolvedValue([]);
      const timeout = new Error('aborted');
      timeout.name = 'AbortError';
      generateContent.mockRejectedValue(timeout);

      await expect(service.ask('Hello', user)).rejects.toBeInstanceOf(
        GatewayTimeoutException,
      );
    });

    it('answers 429 when the model is rate limited', async () => {
      prisma.ticket.findMany.mockResolvedValue([]);
      generateContent.mockRejectedValue(
        new ApiError({ message: 'Too many requests', status: 429 }),
      );

      await expect(service.ask('Hello', user)).rejects.toMatchObject({
        status: HttpStatus.TOO_MANY_REQUESTS,
      });
    });
  });

  describe('draftReply', () => {
    it('answers 404 for a missing ticket without calling the model', async () => {
      prisma.ticket.findUnique.mockResolvedValue(null);

      await expect(
        service.draftReply('missing-ticket', user),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(generateContent).not.toHaveBeenCalled();
    });
  });
});
