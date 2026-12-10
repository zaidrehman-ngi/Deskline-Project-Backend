import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new NotFoundException(`Category ${id} not found`);
    }
    return category;
  }

  async create(dto: CreateCategoryDto) {
    const name = dto.name.trim();
    await this.ensureNameIsFree(name);
    return this.prisma.category.create({ data: { name } });
  }

  async update(id: string, dto: UpdateCategoryDto) {
    await this.findOne(id);
    if (dto.name === undefined) {
      return this.findOne(id);
    }
    const name = dto.name.trim();
    await this.ensureNameIsFree(name, id);
    return this.prisma.category.update({ where: { id }, data: { name } });
  }

  async remove(id: string) {
    await this.findOne(id);
    const ticketCount = await this.prisma.ticket.count({
      where: { categoryId: id },
    });
    if (ticketCount > 0) {
      throw new ConflictException(
        `Category is used by ${ticketCount} ticket(s) and cannot be deleted`,
      );
    }
    await this.prisma.category.delete({ where: { id } });
  }

  private async ensureNameIsFree(name: string, exceptId?: string) {
    const existing = await this.prisma.category.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        id: exceptId ? { not: exceptId } : undefined,
      },
    });
    if (existing) {
      throw new ConflictException(`Category "${name}" already exists`);
    }
  }
}
