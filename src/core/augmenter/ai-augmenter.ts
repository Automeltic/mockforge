import { GeneratedRow, AugmenterConfig } from '../../types/schema';
import { Logger } from '../../utils/logger';

export class AIAugmenter {
  private logger: Logger;
  private config: AugmenterConfig;
  private client?: any;
  private promptTemplate: string;

  constructor(config: AugmenterConfig, logger?: Logger) {
    this.config = config;
    this.logger = logger || new Logger();
    this.promptTemplate = config.promptTemplate || this.getDefaultPromptTemplate();
  }

  private getDefaultPromptTemplate(): string {
    return `You are a data augmentation AI. Improve the following generated data to make it more realistic and natural.
Make minimal changes - only improve realism where needed. Return the data in the same JSON format.

Data to improve:
{data}

Requirements:
- Maintain the same structure and field names
- Keep values that are already realistic
- Improve values that feel artificial or generated
- Keep constraints (like min/max values) in mind
- Return ONLY the improved JSON data, no explanations`;
  }

  async initialize(): Promise<void> {
    if (!this.config.enabled) {
      this.logger.info('AI augmentation is disabled');
      return;
    }

    if (this.config.provider === 'openai') {
      await this.initializeOpenAI();
    } else if (this.config.provider === 'local') {
      await this.initializeLocal();
    } else {
      throw new Error(`Unsupported AI provider: ${this.config.provider}`);
    }
  }

  private async initializeOpenAI(): Promise<void> {
    try {
      const { OpenAI } = await import('openai');
      this.client = new OpenAI({
        apiKey: this.config.apiKey || process.env.OPENAI_API_KEY,
        baseURL: this.config.baseURL,
      });
      this.logger.info('OpenAI client initialized');
    } catch (error: any) {
      throw new Error(`Failed to initialize OpenAI client: ${error.message}`);
    }
  }

  private async initializeLocal(): Promise<void> {
    this.logger.info('Local LLM mode selected - using basic enhancement');
  }

  async augment(data: GeneratedRow[], fieldHints?: Record<string, string>): Promise<GeneratedRow[]> {
    if (!this.config.enabled) {
      return data;
    }

    const augmentedData: GeneratedRow[] = [];

    for (const row of data) {
      const augmentedRow = await this.augmentRow(row, fieldHints);
      augmentedData.push(augmentedRow);
    }

    return augmentedData;
  }

  async augmentRow(row: GeneratedRow, fieldHints?: Record<string, string>): Promise<GeneratedRow> {
    if (!this.config.enabled) {
      return row;
    }

    const augmentedRow = { ...row };

    if (this.config.provider === 'openai' && this.client) {
      try {
        const prompt = this.buildPrompt(row, fieldHints);
        const response = await this.client.chat.completions.create({
          model: this.config.model || 'gpt-4',
          messages: [
            { role: 'system', content: 'You are a data augmentation AI that improves generated test data to make it more realistic.' },
            { role: 'user', content: prompt },
          ],
          temperature: 0.7,
          max_tokens: 2000,
        });

        const content = response.choices[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          Object.assign(augmentedRow, parsed);
        }
      } catch (error: any) {
        this.logger.warn(`AI augmentation failed for row: ${error.message}`);
      }
    } else if (this.config.provider === 'local') {
      this.applyLocalEnhancement(augmentedRow);
    }

    return augmentedRow;
  }

  private buildPrompt(row: GeneratedRow, fieldHints?: Record<string, string>): string {
    let prompt = this.promptTemplate.replace('{data}', JSON.stringify(row, null, 2));

    if (fieldHints) {
      prompt += '\n\nField-specific guidance:\n';
      for (const [field, hint] of Object.entries(fieldHints)) {
        prompt += `- ${field}: ${hint}\n`;
      }
    }

    return prompt;
  }

  private applyLocalEnhancement(row: GeneratedRow): void {
    for (const [key, value] of Object.entries(row)) {
      if (typeof value === 'string' && value.length < 3) {
        continue;
      }

      if (key.toLowerCase().includes('email') && typeof value === 'string') {
        const emailParts = value.split('@');
        if (emailParts.length === 2 && !emailParts[0].includes('.')) {
          const names = emailParts[0].split(/[._]/);
          if (names.length === 2) {
            row[key] = `${names[0]}.${names[1]}@${emailParts[1]}`;
          }
        }
      }

      if (key.toLowerCase().includes('phone') && typeof value === 'string') {
        row[key] = value.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3');
      }

      if (key.toLowerCase().includes('price') || key.toLowerCase().includes('amount') || key.toLowerCase().includes('cost')) {
        if (typeof value === 'number') {
          row[key] = Math.round(value * 100) / 100;
        }
      }
    }
  }

  isEnabled(): boolean {
    return this.config.enabled;
  }

  setPromptTemplate(template: string): void {
    this.promptTemplate = template;
  }

  async close(): Promise<void> {
    if (this.client && this.client.close) {
      await this.client.close();
    }
  }
}

export default AIAugmenter;
