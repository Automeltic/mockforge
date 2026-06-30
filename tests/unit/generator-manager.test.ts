import { GeneratorManager } from '../../src/core/generator/generator-manager';
import { Field } from '../../src/types/schema';

describe('GeneratorManager', () => {
  let generator: GeneratorManager;

  beforeEach(() => {
    generator = new GeneratorManager({ locale: 'en-US' });
  });

  describe('generateFieldValue', () => {
    it('should generate a UUID', () => {
      const field: Field = { name: 'id', type: 'uuid' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      expect((value as string)).toMatch(uuidRegex);
    });

    it('should generate an integer within constraints', () => {
      const field: Field = {
        name: 'age',
        type: 'integer',
        constraints: { min: 18, max: 65 },
      };
      const value = generator.generateFieldValue(field) as number;

      expect(value).toBeGreaterThanOrEqual(18);
      expect(value).toBeLessThanOrEqual(65);
    });

    it('should generate a float within constraints', () => {
      const field: Field = {
        name: 'price',
        type: 'float',
        constraints: { min: 1.5, max: 99.99 },
      };
      const value = generator.generateFieldValue(field) as number;

      expect(value).toBeGreaterThanOrEqual(1.5);
      expect(value).toBeLessThanOrEqual(99.99);
    });

    it('should generate a firstname', () => {
      const field: Field = { name: 'firstname', type: 'firstname' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).length).toBeGreaterThan(0);
    });

    it('should generate a lastname', () => {
      const field: Field = { name: 'lastname', type: 'lastname' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).length).toBeGreaterThan(0);
    });

    it('should generate a fullname', () => {
      const field: Field = { name: 'fullname', type: 'fullname' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string)).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
    });

    it('should generate an email with custom domain', () => {
      const field: Field = { name: 'email', type: 'email', domain: 'test.com' };
      const value = generator.generateFieldValue(field) as string;

      expect(value).toMatch(/@test\.com$/);
    });

    it('should generate a phone number', () => {
      const field: Field = { name: 'phone', type: 'phone' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).length).toBeGreaterThan(0);
    });

    it('should generate a boolean', () => {
      const field: Field = { name: 'active', type: 'boolean' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('boolean');
    });

    it('should generate a date within constraints', () => {
      const field: Field = {
        name: 'created_at',
        type: 'date',
        constraints: { min: '2020-01-01', max: '2024-12-31' },
      };
      const value = generator.generateFieldValue(field) as string;
      const date = new Date(value);

      expect(date.getFullYear()).toBeGreaterThanOrEqual(2020);
      expect(date.getFullYear()).toBeLessThanOrEqual(2024);
    });

    it('should generate an address', () => {
      const field: Field = { name: 'address', type: 'address' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).length).toBeGreaterThan(0);
    });

    it('should generate a city', () => {
      const field: Field = { name: 'city', type: 'city' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).length).toBeGreaterThan(0);
    });

    it('should generate a state', () => {
      const field: Field = { name: 'state', type: 'state' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).length).toBeGreaterThan(0);
    });

    it('should generate a country', () => {
      const field: Field = { name: 'country', type: 'country' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).length).toBeGreaterThan(0);
    });

    it('should generate a zipcode', () => {
      const field: Field = { name: 'zipcode', type: 'zipcode' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).length).toBeGreaterThan(0);
    });

    it('should generate a company name', () => {
      const field: Field = { name: 'company', type: 'company' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).length).toBeGreaterThan(0);
    });

    it('should generate a URL', () => {
      const field: Field = { name: 'website', type: 'url' };
      const value = generator.generateFieldValue(field) as string;

      expect(value).toMatch(/^https?:\/\//);
    });

    it('should generate an SSN', () => {
      const field: Field = { name: 'ssn', type: 'ssn' };
      const value = generator.generateFieldValue(field) as string;

      expect(value).toMatch(/^\d{3}-\d{2}-\d{4}$/);
    });

    it('should generate a credit card number', () => {
      const field: Field = { name: 'card', type: 'creditcard' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).replace(/\s/g, '').length).toBeGreaterThanOrEqual(13);
    });

    it('should generate currency', () => {
      const field: Field = { name: 'currency', type: 'currency' };
      const value = generator.generateFieldValue(field);

      expect(typeof value === 'string' || typeof value === 'object').toBe(true);
    });

    it('should generate a paragraph', () => {
      const field: Field = { name: 'description', type: 'paragraph' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).split(' ').length).toBeGreaterThan(5);
    });

    it('should generate a sentence', () => {
      const field: Field = { name: 'text', type: 'sentence' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).endsWith('.')).toBe(true);
    });

    it('should generate a word', () => {
      const field: Field = { name: 'word', type: 'word' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
      expect((value as string).split(' ').length).toBe(1);
    });

    it('should generate an IPV4 address', () => {
      const field: Field = { name: 'ip', type: 'ipv4' };
      const value = generator.generateFieldValue(field) as string;

      expect(value).toMatch(/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/);
    });

    it('should generate gender', () => {
      const field: Field = { name: 'gender', type: 'gender' };
      const value = generator.generateFieldValue(field);

      expect(typeof value).toBe('string');
    });

    it('should generate age within constraints', () => {
      const field: Field = {
        name: 'age',
        type: 'age',
        constraints: { min: 21, max: 65 },
      };
      const value = generator.generateFieldValue(field) as number;

      expect(value).toBeGreaterThanOrEqual(21);
      expect(value).toBeLessThanOrEqual(65);
    });

    it('should generate latitude', () => {
      const field: Field = { name: 'lat', type: 'latitude' };
      const value = generator.generateFieldValue(field) as number;

      expect(value).toBeGreaterThanOrEqual(-90);
      expect(value).toBeLessThanOrEqual(90);
    });

    it('should generate longitude', () => {
      const field: Field = { name: 'lng', type: 'longitude' };
      const value = generator.generateFieldValue(field) as number;

      expect(value).toBeGreaterThanOrEqual(-180);
      expect(value).toBeLessThanOrEqual(180);
    });

    it('should generate a string within length constraints', () => {
      const field: Field = {
        name: 'code',
        type: 'string',
        constraints: { min: 5, max: 10 },
      };
      const value = generator.generateFieldValue(field) as string;

      expect(value.length).toBeGreaterThanOrEqual(5);
      expect(value.length).toBeLessThanOrEqual(10);
    });

    it('should generate enum values', () => {
      const field: Field = {
        name: 'status',
        type: 'string',
        constraints: { enum: ['active', 'inactive', 'pending'] },
      };

      for (let i = 0; i < 10; i++) {
        const value = generator.generateFieldValue(field);
        expect(['active', 'inactive', 'pending'].includes(value as string)).toBe(true);
      }
    });

    it('should generate between type with numeric range', () => {
      const field: Field = {
        name: 'count',
        type: 'between',
        constraints: { min: 100, max: 200 },
      };
      const value = generator.generateFieldValue(field) as number;

      expect(value).toBeGreaterThanOrEqual(100);
      expect(value).toBeLessThanOrEqual(200);
    });
  });

  describe('generateRow', () => {
    it('should generate a row with all fields', () => {
      const fields: Field[] = [
        { name: 'id', type: 'uuid' },
        { name: 'name', type: 'fullname' },
        { name: 'email', type: 'email' },
        { name: 'age', type: 'integer', constraints: { min: 18, max: 99 } },
      ];

      const row = generator.generateRow(fields);

      expect(Object.keys(row)).toHaveLength(4);
      expect(row.id).toBeDefined();
      expect(row.name).toBeDefined();
      expect(row.email).toBeDefined();
      expect(typeof row.age).toBe('number');
    });

    it('should handle empty fields array', () => {
      const row = generator.generateRow([]);
      expect(Object.keys(row)).toHaveLength(0);
    });
  });

  describe('generateRows', () => {
    it('should generate multiple rows', () => {
      const fields: Field[] = [
        { name: 'id', type: 'uuid' },
        { name: 'name', type: 'firstname' },
      ];

      const rows = generator.generateRows(fields, 10);

      expect(rows).toHaveLength(10);
    });

    it('should call progress callback periodically', () => {
      const fields: Field[] = [{ name: 'id', type: 'uuid' }];
      let progressCount = 0;

      generator.generateRows(fields, 250, (current) => {
        if (current % 100 === 0) progressCount++;
      });

      expect(progressCount).toBeGreaterThan(0);
    });
  });

  describe('registerCustomGenerator', () => {
    it('should register and use a custom generator', () => {
      const customGen = jest.fn(() => 'custom-value');
      generator.registerCustomGenerator('custom', customGen);

      const field: Field = {
        name: 'custom_field',
        type: 'custom',
        generator: { name: 'custom' },
      };

      const value = generator.generateFieldValue(field);
      expect(value).toBe('custom-value');
      expect(customGen).toHaveBeenCalled();
    });

    it('should throw error for unknown custom generator', () => {
      const field: Field = {
        name: 'custom_field',
        type: 'custom',
        generator: { name: 'unknown' },
      };

      expect(() => {
        generator.generateFieldValue(field);
      }).toThrow('Custom generator not found: unknown');
    });
  });

  describe('validateValue', () => {
    it('should validate required fields', () => {
      expect(generator.validateValue(null, { required: true })).toBe(false);
      expect(generator.validateValue(undefined, { required: true })).toBe(false);
      expect(generator.validateValue('', { required: true })).toBe(false);
      expect(generator.validateValue('value', { required: true })).toBe(true);
    });

    it('should validate min/max for numbers', () => {
      expect(generator.validateValue(5, { min: 10 })).toBe(false);
      expect(generator.validateValue(15, { min: 10 })).toBe(true);
      expect(generator.validateValue(5, { max: 10 })).toBe(true);
      expect(generator.validateValue(15, { max: 10 })).toBe(false);
    });

    it('should validate string length constraints', () => {
      const result1 = generator.validateValue('ab', { min: 5 });
      expect(result1).toBe(false);
      expect(generator.validateValue('abcdef', { min: 5 })).toBe(true);
      expect(generator.validateValue('abc', { max: 5 })).toBe(true);
      expect(generator.validateValue('abcdefgh', { max: 5 })).toBe(false);
    });

    it('should validate enum values', () => {
      expect(generator.validateValue('red', { enum: ['red', 'blue', 'green'] })).toBe(true);
      expect(generator.validateValue('yellow', { enum: ['red', 'blue', 'green'] })).toBe(false);
    });

    it('should validate regex patterns', () => {
      expect(generator.validateValue('ABC123', { regex: '^[A-Z]{3}\\d{3}$' })).toBe(true);
      expect(generator.validateValue('abc123', { regex: '^[A-Z]{3}\\d{3}$' })).toBe(false);
    });
  });
});
