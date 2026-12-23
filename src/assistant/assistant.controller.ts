import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AssistantService } from './assistant.service';
import { AskQuestionDto } from './dto/ask-question.dto';

@ApiTags('Assistant')
@ApiBearerAuth()
@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('ask')
  @HttpCode(HttpStatus.OK)
  ask(@Body() dto: AskQuestionDto, @CurrentUser() user: AuthUser) {
    return this.assistantService.ask(dto.question, user);
  }

  @Post('tickets/:id/draft-reply')
  @HttpCode(HttpStatus.OK)
  @Roles('AGENT', 'ADMIN')
  draftReply(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.assistantService.draftReply(id, user);
  }
}
