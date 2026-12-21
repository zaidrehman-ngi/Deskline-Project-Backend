import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AssistantService } from './assistant.service';
import { AskQuestionDto } from './dto/ask-question.dto';

@ApiTags('Assistant')
@ApiBearerAuth()
@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('ask')
  @HttpCode(HttpStatus.OK)
  ask(@Body() dto: AskQuestionDto) {
    return this.assistantService.ask(dto.question);
  }
}
