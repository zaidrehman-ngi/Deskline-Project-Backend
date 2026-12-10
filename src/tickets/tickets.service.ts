import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { ListTicketsQueryDto } from './dto/list-tickets-query.dto';

const ticketInclude = {
  category: { select: { id: true, name: true } },
  requester: { select: { id: true, name: true, email: true } },
  assignee: { select: { id: true, name: true, email: true } },
};

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTicketDto, user: AuthUser) {
    await this.ensureCategoryExists(dto.categoryId);
    return this.prisma.ticket.create({
      data: { ...dto, requesterId: user.id },
      include: ticketInclude,
    });
  }

  async findAll(query: ListTicketsQueryDto, user: AuthUser) {
    const { status, priority, categoryId, assigneeId, search } = query;
    const sortBy = query.sortBy ?? 'createdAt';
    const order = query.order ?? 'desc';
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const where: Prisma.TicketWhereInput = {
      status,
      priority,
      categoryId,
      assigneeId,
    };
    if (user.role === 'REQUESTER') {
      where.requesterId = user.id;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.ticket.findMany({
        where,
        orderBy: [{ [sortBy]: order }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: ticketInclude,
      }),
      this.prisma.ticket.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string, user: AuthUser) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: ticketInclude,
    });
    if (!ticket || !this.canView(ticket.requesterId, user)) {
      throw new NotFoundException(`Ticket ${id} not found`);
    }
    return ticket;
  }

  async update(id: string, dto: UpdateTicketDto, user: AuthUser) {
    const ticket = await this.findOne(id, user);
    if (user.role === 'REQUESTER') {
      this.checkRequesterUpdate(dto);
    } else if (dto.assigneeId !== undefined) {
      this.checkAssignee(dto.assigneeId, ticket.assigneeId, user);
    }
    if (dto.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
    }
    return this.prisma.ticket.update({
      where: { id },
      data: dto,
      include: ticketInclude,
    });
  }

  async remove(id: string, user: AuthUser) {
    await this.findOne(id, user);
    await this.prisma.ticket.delete({ where: { id } });
  }

  private canView(requesterId: string, user: AuthUser) {
    return user.role !== 'REQUESTER' || requesterId === user.id;
  }

  private checkRequesterUpdate(dto: UpdateTicketDto) {
    if (dto.priority !== undefined || dto.assigneeId !== undefined) {
      throw new ForbiddenException(
        'Only agents and admins can change priority or assignee',
      );
    }
    if (dto.status !== undefined && dto.status !== 'CLOSED') {
      throw new ForbiddenException('Requesters can only close their tickets');
    }
  }

  private async ensureCategoryExists(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new BadRequestException('Category not found');
    }
  }

  private checkAssignee(
    assigneeId: string | null,
    currentAssigneeId: string | null,
    user: AuthUser,
  ) {
    if (assigneeId === user.id) {
      return;
    }
    if (assigneeId === null && currentAssigneeId === user.id) {
      return;
    }
    throw new ForbiddenException('You can only assign tickets to yourself');
  }
}
