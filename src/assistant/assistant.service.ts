import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

@Injectable()
export class AssistantService {
  private readonly ai: GoogleGenAI;
  private readonly model: string;

  constructor(config: ConfigService) {
    this.ai = new GoogleGenAI({
      apiKey: config.getOrThrow<string>('GEMINI_API_KEY'),
    });
    this.model = config.getOrThrow<string>('GEMINI_MODEL');
  }

  async ask(question: string) {
    const response = await this.ai.models.generateContent({
      model: this.model,
      contents: question,
    });
    return { answer: response.text ?? '' };
  }
}
