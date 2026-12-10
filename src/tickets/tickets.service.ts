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

  findAll(user: AuthUser) {
    const where: Prisma.TicketWhereInput =
      user.role === 'REQUESTER' ? { requesterId: user.id } : {};
    return this.prisma.ticket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: ticketInclude,
    });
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
    await this.findOne(id, user);
    if (user.role === 'REQUESTER') {
      this.checkRequesterUpdate(dto);
    }
    if (dto.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
    }
    if (dto.assigneeId) {
      await this.ensureAssignable(dto.assigneeId);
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

  private async ensureAssignable(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.role === 'REQUESTER') {
      throw new BadRequestException('Assignee must be an agent or admin');
    }
  }
}
