import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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

  async create(dto: CreateTicketDto) {
    await this.ensureCategoryExists(dto.categoryId);
    await this.ensureUserExists(dto.requesterId);
    return this.prisma.ticket.create({ data: dto, include: ticketInclude });
  }

  findAll() {
    return this.prisma.ticket.findMany({
      orderBy: { createdAt: 'desc' },
      include: ticketInclude,
    });
  }

  async findOne(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: ticketInclude,
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket ${id} not found`);
    }
    return ticket;
  }

  async update(id: string, dto: UpdateTicketDto) {
    await this.findOne(id);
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

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.ticket.delete({ where: { id } });
  }

  private async ensureCategoryExists(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new BadRequestException('Category not found');
    }
  }

  private async ensureUserExists(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new BadRequestException('Requester not found');
    }
  }

  private async ensureAssignable(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.role === 'REQUESTER') {
      throw new BadRequestException('Assignee must be an agent or admin');
    }
  }
}
