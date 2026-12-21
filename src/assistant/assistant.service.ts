import {
  BadGatewayException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiError, GoogleGenAI } from '@google/genai';

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  private readonly ai: GoogleGenAI;
  private readonly model: string;

  constructor(config: ConfigService) {
    this.ai = new GoogleGenAI({
      apiKey: config.getOrThrow<string>('GEMINI_API_KEY'),
    });
    this.model = config.getOrThrow<string>('GEMINI_MODEL');
  }

  async ask(question: string) {
    let answer: string | undefined;

    try {
      const response = await this.ai.models.generateContent({
        model: this.model,
        contents: question,
      });
      answer = response.text;
    } catch (error) {
      throw this.toHttpError(error);
    }

    if (!answer) {
      this.logger.warn('The model returned an empty answer');
      throw new BadGatewayException('The assistant did not return an answer');
    }

    return { answer };
  }

  private toHttpError(error: unknown) {
    if (error instanceof ApiError) {
      this.logger.error(
        `Model call failed with ${error.status}: ${error.message}`,
      );
      if (error.status === 429) {
        return new HttpException(
          'The assistant is busy, please try again in a minute',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    } else {
      this.logger.error(`Model call failed: ${String(error)}`);
    }
    return new BadGatewayException('The assistant is not available right now');
  }
}
