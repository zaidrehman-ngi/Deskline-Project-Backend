import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import type { PrismaService } from '../prisma/prisma.service';
import { TicketsService } from './tickets.service';

const requester: AuthUser = {
  id: 'requester-1',
  name: 'Usman',
  email: 'usman@deskline.test',
  role: 'REQUESTER',
};
const otherRequester: AuthUser = {
  id: 'requester-2',
  name: 'Ayesha',
  email: 'ayesha@deskline.test',
  role: 'REQUESTER',
};
const agent: AuthUser = {
  id: 'agent-1',
  name: 'Bilal',
  email: 'bilal@deskline.test',
  role: 'AGENT',
};

const ticket = {
  id: 'ticket-1',
  requesterId: requester.id,
  assigneeId: null as string | null,
};

function createPrismaMock() {
  return {
    ticket: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    category: { findUnique: jest.fn() },
    $transaction: jest.fn((queries: unknown[]) => Promise.all(queries)),
  };
}

describe('TicketsService', () => {
  let prisma: ReturnType<typeof createPrismaMock>;
  let service: TicketsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new TicketsService(prisma as unknown as PrismaService);
  });

  describe('findAll', () => {
    beforeEach(() => {
      prisma.ticket.findMany.mockResolvedValue([]);
      prisma.ticket.count.mockResolvedValue(0);
    });

    it('limits a requester to their own tickets', async () => {
      await service.findAll({}, requester);

      expect(prisma.ticket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ requesterId: requester.id }),
        }),
      );
    });

    it('lets an agent see every ticket', async () => {
      await service.findAll({}, agent);

      const { where } = prisma.ticket.findMany.mock.calls[0][0];
      expect(where.requesterId).toBeUndefined();
    });
  });

  describe('findOne', () => {
    it("hides another user's ticket from a requester with 404", async () => {
      prisma.ticket.findUnique.mockResolvedValue(ticket);

      await expect(
        service.findOne(ticket.id, otherRequester),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('lets an agent open any ticket', async () => {
      prisma.ticket.findUnique.mockResolvedValue(ticket);

      await expect(service.findOne(ticket.id, agent)).resolves.toEqual(ticket);
    });
  });

  describe('update', () => {
    beforeEach(() => {
      prisma.ticket.findUnique.mockResolvedValue(ticket);
      prisma.ticket.update.mockResolvedValue(ticket);
    });

    it('refuses a requester changing priority', async () => {
      await expect(
        service.update(ticket.id, { priority: 'HIGH' }, requester),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.ticket.update).not.toHaveBeenCalled();
    });

    it('lets a requester close their ticket but not move it to another status', async () => {
      await expect(
        service.update(ticket.id, { status: 'IN_PROGRESS' }, requester),
      ).rejects.toBeInstanceOf(ForbiddenException);

      await service.update(ticket.id, { status: 'CLOSED' }, requester);
      expect(prisma.ticket.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { status: 'CLOSED' } }),
      );
    });

    it('refuses an agent assigning a ticket to someone else', async () => {
      await expect(
        service.update(ticket.id, { assigneeId: 'agent-2' }, agent),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.ticket.update).not.toHaveBeenCalled();
    });

    it('lets an agent assign a ticket to themselves and unassign it again', async () => {
      await service.update(ticket.id, { assigneeId: agent.id }, agent);

      prisma.ticket.findUnique.mockResolvedValue({
        ...ticket,
        assigneeId: agent.id,
      });
      await service.update(ticket.id, { assigneeId: null }, agent);

      expect(prisma.ticket.update).toHaveBeenCalledTimes(2);
    });
  });

  describe('create', () => {
    it('refuses a category that does not exist', async () => {
      prisma.category.findUnique.mockResolvedValue(null);

      await expect(
        service.create(
          { title: 'Printer', description: 'Jams', categoryId: 'missing' },
          requester,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.ticket.create).not.toHaveBeenCalled();
    });

    it('always sets the requester from the signed-in user', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 'category-1' });

      await service.create(
        { title: 'Printer', description: 'Jams', categoryId: 'category-1' },
        requester,
      );

      expect(prisma.ticket.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ requesterId: requester.id }),
        }),
      );
    });
  });
});
