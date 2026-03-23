import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';

export interface CbtAnalysisResult {
  distortions: Array<{
    distortion_word: string;
    keyword: string;
    signal_type: string;
    message: string;
  }>;
  deep_pattern: string;
  new_aspect: string;
  encouragement: string;
  thinking_qna: string;
  first_step: string;
  first_step_estimated_minutes: number;
  preparation: string;
  why: string;
}

@Injectable()
export class GptService {
  private readonly logger = new Logger(GptService.name);
  private readonly openai: OpenAI;
  private readonly promptTemplate: string;

  constructor(private configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get<string>('OPENAI_API_KEY'),
    });

    const promptPath = path.join(__dirname, '..', '..', 'prompts', 'cbt-analysis.txt');
    this.promptTemplate = fs.readFileSync(promptPath, 'utf-8');
  }

  async analyzeCbt(challengeRecord: string, mood: string): Promise<CbtAnalysisResult> {
    const prompt = this.promptTemplate
      .replace('{{challenge_record}}', challengeRecord)
      .replace('{{mood}}', mood || '정보 없음');

    const model = this.configService.get<string>('OPENAI_MODEL', 'gpt-4o');

    // The ConfigService returns env values as strings; OpenAI expects a numeric temperature.
    const rawTemperature = this.configService.get<string>('OPENAI_TEMPERATURE');
    const temperature = rawTemperature != null ? parseFloat(rawTemperature) : 0.7;
    const effectiveTemperature = Number.isFinite(temperature) ? temperature : 0.7;

    const response = await this.openai.chat.completions.create({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: effectiveTemperature,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0].message.content;
    const result: CbtAnalysisResult = JSON.parse(content ?? '{}');

    this.logger.log('=== CBT AI 분석 결과 ===');
    console.log(JSON.stringify(result, null, 2));
    this.logger.log('========================');

    return result;
  }
}
