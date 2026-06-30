import { Field, GeneratedRow, FieldConstraints, ForeignKeyMap } from '../../types/schema';
import { Logger } from '../../utils/logger';
import Chance from 'chance';
import faker from 'faker';

export interface GeneratorManagerOptions {
  locale?: string;
  verbose?: boolean;
  foreignKeyMap?: ForeignKeyMap;
}

export class GeneratorManager {
  private logger: Logger;
  private chanceInstance: Chance.Chance;
  private fakerInstance: typeof faker;
  private customGenerators: Map<string, (params?: Record<string, unknown>) => unknown>;
  private customValidators: Map<string, (value: unknown, constraints?: FieldConstraints) => boolean>;
  private foreignKeyMap: ForeignKeyMap;

  constructor(options: GeneratorManagerOptions = {}) {
    this.logger = new Logger(options.verbose);
    this.chanceInstance = new Chance(options.locale || 'en-US');
    this.fakerInstance = faker;
    this.fakerInstance.locale = options.locale || 'en-US';
    this.customGenerators = new Map();
    this.customValidators = new Map();
    this.foreignKeyMap = options.foreignKeyMap || {};
  }

  registerCustomGenerator(name: string, generator: (params?: Record<string, unknown>) => unknown): void {
    this.customGenerators.set(name, generator);
    this.logger.debug(`Registered custom generator: ${name}`);
  }

  registerCustomValidator(name: string, validator: (value: unknown, constraints?: FieldConstraints) => boolean): void {
    this.customValidators.set(name, validator);
    this.logger.debug(`Registered custom validator: ${name}`);
  }

  setForeignKeyMap(map: ForeignKeyMap): void {
    this.foreignKeyMap = map;
  }

  generateFieldValue(field: Field): unknown {
    const { type, constraints, domain } = field;

    if (type === 'custom') {
      const customGen = this.customGenerators.get(field.generator?.name || '');
      if (customGen) {
        return customGen(field.generator?.params);
      }
      throw new Error(`Custom generator not found: ${field.generator?.name}`);
    }

    let value: unknown;

    switch (type) {
      case 'string':
      case 'text':
        value = this.generateString(constraints);
        break;
      case 'firstname':
        value = this.chanceInstance.first();
        break;
      case 'lastname':
        value = this.chanceInstance.last();
        break;
      case 'fullname':
        value = `${this.chanceInstance.first()} ${this.chanceInstance.last()}`;
        break;
      case 'email':
        value = this.generateEmail(field);
        break;
      case 'phone':
        value = this.chanceInstance.phone();
        break;
      case 'uuid':
        value = this.chanceInstance.guid();
        break;
      case 'integer':
        value = this.generateInteger(constraints);
        break;
      case 'float':
        value = this.generateFloat(constraints);
        break;
      case 'boolean':
        value = this.chanceInstance.bool();
        break;
      case 'date':
        value = this.generateDate(constraints);
        break;
      case 'datetime':
        value = this.generateDateTime(constraints);
        break;
      case 'timestamp':
        value = this.generateTimestamp(constraints);
        break;
      case 'between':
        value = this.generateBetween(constraints);
        break;
      case 'address':
        value = this.chanceInstance.address();
        break;
      case 'city':
        value = this.chanceInstance.city();
        break;
      case 'state':
        value = this.chanceInstance.state();
        break;
      case 'country':
        value = this.chanceInstance.country();
        break;
      case 'zipcode':
        value = this.chanceInstance.zip();
        break;
      case 'company':
        value = this.chanceInstance.company();
        break;
      case 'url':
        value = this.chanceInstance.url();
        break;
      case 'color':
        value = this.chanceInstance.color();
        break;
      case 'hexColor':
        value = this.generateHexColor();
        break;
      case 'domain':
        value = this.chanceInstance.domain();
        break;
      case 'ip':
        value = this.chanceInstance.ip();
        break;
      case 'ipv4':
        value = this.generateIPv4();
        break;
      case 'ipv6':
        value = this.chanceInstance.ipv6();
        break;
      case 'useragent':
        value = this.generateUserAgent();
        break;
      case 'creditcard':
        value = this.chanceInstance.cc();
        break;
      case 'currency':
        value = this.chanceInstance.currency();
        break;
      case 'money':
        value = this.chanceInstance.dollar();
        break;
      case 'paragraph':
        value = this.chanceInstance.paragraph();
        break;
      case 'sentence':
        value = this.chanceInstance.sentence();
        break;
      case 'word':
        value = this.chanceInstance.word();
        break;
      case 'words':
        value = this.generateWords();
        break;
      case 'ssn':
        value = this.chanceInstance.ssn();
        break;
      case 'avatar':
        value = this.fakerInstance.image.avatar();
        break;
      case 'gender':
        value = this.chanceInstance.gender();
        break;
      case 'age':
        value = this.generateAge(constraints);
        break;
      case 'genderize':
        value = this.chanceInstance.pickone(['male', 'female']);
        break;
      case 'hammertime':
        value = this.chanceInstance.hammertime();
        break;
      case 'university':
        value = this.chanceInstance.pickone([
          'Harvard University', 'Stanford University', 'MIT', 'Yale University',
          'Princeton University', 'Columbia University', 'University of California Berkeley',
          'University of Chicago', 'University of Pennsylvania', 'Cornell University'
        ]);
        break;
      case 'latitude':
        value = this.chanceInstance.latitude();
        break;
      case 'longitude':
        value = this.chanceInstance.longitude();
        break;
      case '自制':
        value = this.generateChineseName();
        break;
      default:
        value = this.chanceInstance.string();
    }

    if (constraints?.enum && Array.isArray(constraints.enum)) {
      value = this.chanceInstance.pickone(constraints.enum.map(String));
    }

    if (constraints?.regex) {
      const regex = new RegExp(constraints.regex);
      let attempts = 0;
      const maxAttempts = 100;
      while (!regex.test(String(value)) && attempts < maxAttempts) {
        value = this.generateFieldValue(field);
        attempts++;
      }
    }

    return value;
  }

  private generateString(constraints?: FieldConstraints): string {
    const min = (constraints?.min as number) ?? 5;
    const max = (constraints?.max as number) ?? 20;
    return this.chanceInstance.string({ length: this.chanceInstance.integer({ min, max }) });
  }

  private generateInteger(constraints?: FieldConstraints): number {
    const min = (constraints?.min as number) ?? 0;
    const max = (constraints?.max as number) ?? 1000;
    return this.chanceInstance.integer({ min, max });
  }

  private generateFloat(constraints?: FieldConstraints): number {
    const min = (constraints?.min as number) ?? 0;
    const max = (constraints?.max as number) ?? 1000;
    return this.chanceInstance.floating({ min, max, fixed: 2 });
  }

  private generateDate(constraints?: FieldConstraints): string {
    if (constraints?.min && constraints?.max) {
      const minDate = new Date(constraints.min as string);
      const maxDate = new Date(constraints.max as string);
      const date = this.chanceInstance.date({ min: minDate, max: maxDate }) as Date;
      return date.toISOString().split('T')[0];
    }
    const date = this.chanceInstance.date() as Date;
    return date.toISOString().split('T')[0];
  }

  private generateDateTime(constraints?: FieldConstraints): string {
    if (constraints?.min && constraints?.max) {
      const minDate = new Date(constraints.min as string);
      const maxDate = new Date(constraints.max as string);
      const date = this.chanceInstance.date({ min: minDate, max: maxDate }) as Date;
      return date.toISOString();
    }
    const date = this.chanceInstance.date() as Date;
    return date.toISOString();
  }

  private generateTimestamp(constraints?: FieldConstraints): number {
    if (constraints?.min && constraints?.max) {
      const minDate = new Date(constraints.min as string).getTime();
      const maxDate = new Date(constraints.max as string).getTime();
      return this.chanceInstance.integer({ min: minDate, max: maxDate });
    }
    return this.chanceInstance.timestamp();
  }

  private generateBetween(constraints?: FieldConstraints): number | string {
    if (constraints?.min !== undefined && constraints?.max !== undefined) {
      if (typeof constraints.min === 'number' && typeof constraints.max === 'number') {
        return this.chanceInstance.integer({ min: constraints.min, max: constraints.max });
      }
      if (typeof constraints.min === 'string' && typeof constraints.max === 'string') {
        const minDate = new Date(constraints.min);
        const maxDate = new Date(constraints.max);
        const date = this.chanceInstance.date({ min: minDate, max: maxDate }) as Date;
        return date.toISOString();
      }
    }
    return this.chanceInstance.integer({ min: 0, max: 100 });
  }

  private generateAge(constraints?: FieldConstraints): number {
    const min = (constraints?.min as number) ?? 18;
    const max = (constraints?.max as number) ?? 99;
    return this.chanceInstance.integer({ min, max });
  }

  private generateEmail(field: Field): string {
    const domain = field.domain || this.chanceInstance.domain();
    const firstName = this.chanceInstance.first().toLowerCase();
    const lastName = this.chanceInstance.last().toLowerCase();
    const separator = this.chanceInstance.pickone(['.', '_', '']);
    const number = this.chanceInstance.bool() ? this.chanceInstance.integer({ min: 1, max: 99 }) : '';
    return `${firstName}${separator}${lastName}${number}@${domain}`;
  }

  private generateHexColor(): string {
    const hex = this.chanceInstance.integer({ min: 0, max: 16777215 });
    return '#' + hex.toString(16).padStart(6, '0');
  }

  private generateIPv4(): string {
    return `${this.chanceInstance.integer({ min: 1, max: 255 })}.${this.chanceInstance.integer({ min: 0, max: 255 })}.${this.chanceInstance.integer({ min: 0, max: 255 })}.${this.chanceInstance.integer({ min: 0, max: 255 })}`;
  }

  private generateUserAgent(): string {
    const browsers = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
    ];
    return this.chanceInstance.pickone(browsers);
  }

  private generateWords(): string {
    const count = this.chanceInstance.integer({ min: 2, max: 8 });
    const words: string[] = [];
    for (let i = 0; i < count; i++) {
      words.push(this.chanceInstance.word());
    }
    return words.join(' ');
  }

  private generateChineseName(): string {
    const surnames = ['李', '王', '张', '刘', '陈', '杨', '黄', '赵', '周', '吴', '徐', '孙', '马', '朱', '胡', '郭', '林', '何', '高', '罗'];
    const givenNames = ['伟', '芳', '娜', '秀英', '敏', '静', '丽', '强', '磊', '军', '洋', '勇', '艳', '杰', '涛', '明', '超', '秀兰', '霞', '平'];
    return `${this.chanceInstance.pickone(surnames)}${this.chanceInstance.pickone(givenNames)}`;
  }

  generateRow(fields: { name: string; type: string; constraints?: FieldConstraints; domain?: string; generator?: { name: string; params?: Record<string, unknown> } }[]): GeneratedRow {
    const row: GeneratedRow = {};

    for (const field of fields) {
      const value = this.generateFieldValue(field as any);
      row[field.name] = value;
    }

    return row;
  }

  generateRows(fields: { name: string; type: string; constraints?: FieldConstraints; domain?: string; generator?: { name: string; params?: Record<string, unknown> } }[], count: number, onProgress?: (current: number, total: number) => void): GeneratedRow[] {
    const rows: GeneratedRow[] = [];

    for (let i = 0; i < count; i++) {
      rows.push(this.generateRow(fields));

      if (onProgress && (i + 1) % 100 === 0) {
        onProgress(i + 1, count);
      }
    }

    return rows;
  }

  validateValue(value: unknown, constraints?: FieldConstraints): boolean {
    if (!constraints) return true;

    if (constraints.required && (value === null || value === undefined || value === '')) {
      return false;
    }

    if (constraints.min !== undefined && typeof value === 'number') {
      if (value < (constraints.min as number)) return false;
    }

    if (constraints.max !== undefined && typeof value === 'number') {
      if (value > (constraints.max as number)) return false;
    }

    if (constraints.min !== undefined && typeof value === 'string') {
      if (value.length < (constraints.min as number)) return false;
    }

    if (constraints.max !== undefined && typeof value === 'string') {
      if (value.length > (constraints.max as number)) return false;
    }

    if (constraints.enum && Array.isArray(constraints.enum)) {
      if (!constraints.enum.includes(value as string | number)) return false;
    }

    if (constraints.regex && typeof value === 'string') {
      try {
        const regex = new RegExp(constraints.regex);
        if (!regex.test(value)) return false;
      } catch {
        return false;
      }
    }

    if (constraints.unique) {
      return true; // uniqueness cannot be validated per-value without context
    }

    return true;
  }

  getCustomGenerators(): Map<string, (params?: Record<string, unknown>) => unknown> {
    return this.customGenerators;
  }

  getForeignKeyMap(): ForeignKeyMap {
    return this.foreignKeyMap;
  }
}

export default GeneratorManager;
