import { Injectable } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { PrismaService } from '../prisma/prisma.service';
import { TicketsService } from '../tickets/tickets.service';
import { CreateCommentDto } from './dto/create-comment.dto';

const commentInclude = {
  author: { select: { id: true, name: true, role: true } },
};

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ticketsService: TicketsService,
  ) {}

  async findAll(ticketId: string, user: AuthUser) {
    await this.ticketsService.findOne(ticketId, user);
    return this.prisma.comment.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'asc' },
      include: commentInclude,
    });
  }

  async create(ticketId: string, dto: CreateCommentDto, user: AuthUser) {
    await this.ticketsService.findOne(ticketId, user);
    return this.prisma.comment.create({
      data: { body: dto.body, ticketId, authorId: user.id },
      include: commentInclude,
    });
  }
}
