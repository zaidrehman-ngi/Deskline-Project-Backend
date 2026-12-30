import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { TicketsModule } from './tickets/tickets.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { CommentsModule } from './comments/comments.module';
import { AssistantModule } from './assistant/assistant.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env.local' }),
    HealthModule,
    PrismaModule,
    TicketsModule,
    UsersModule,
    AuthModule,
    CategoriesModule,
    CommentsModule,
    AssistantModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
