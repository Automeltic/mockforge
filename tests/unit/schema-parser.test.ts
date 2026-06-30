import { SchemaParser } from '../../src/core/parser/schema-parser';

describe('SchemaParser', () => {
  let parser: SchemaParser;

  beforeEach(() => {
    parser = new SchemaParser();
  });

  describe('loadSchema', () => {
    it('should load a valid YAML schema', async () => {
      const schemaContent = `
version: "1.0"
locale: en-US
outputFormat: json
count: 100

tables:
  - name: users
    rowCount: 50
    fields:
      - name: id
        type: uuid
      - name: email
        type: email
`;

      const schema = parser.parseFromString(schemaContent, 'yaml');

      expect(schema.version).toBe('1.0');
      expect(schema.locale).toBe('en-US');
      expect(schema.outputFormat).toBe('json');
      expect(schema.count).toBe(100);
      expect(schema.tables).toHaveLength(1);
      expect(schema.tables[0].name).toBe('users');
      expect(schema.tables[0].rowCount).toBe(50);
      expect(schema.tables[0].fields).toHaveLength(2);
    });

    it('should load a valid JSON schema', async () => {
      const schemaContent = JSON.stringify({
        version: '1.0',
        locale: 'en-US',
        outputFormat: 'csv',
        count: 200,
        tables: [
          {
            name: 'products',
            fields: [
              { name: 'id', type: 'uuid' },
              { name: 'name', type: 'string' },
            ],
          },
        ],
      });

      const schema = parser.parseFromString(schemaContent, 'json');

      expect(schema.outputFormat).toBe('csv');
      expect(schema.count).toBe(200);
      expect(schema.tables[0].name).toBe('products');
    });

    it('should throw error for invalid YAML', async () => {
      const invalidContent = `
version: "1.0"
tables:
  - name: users
    fields: invalid_here
`;

      expect(() => {
        parser.parseFromString(invalidContent, 'yaml');
      }).toThrow();
    });

    it('should throw error for invalid JSON', async () => {
      const invalidContent = '{ invalid json }';

      expect(() => {
        parser.parseFromString(invalidContent, 'json');
      }).toThrow();
    });

    it('should throw error for missing tables', async () => {
      const content = `
version: "1.0"
tables: []
`;
      expect(() => {
        parser.parseFromString(content, 'yaml');
      }).toThrow('Schema must contain at least one table');
    });
  });

  describe('normalizeSchema', () => {
    it('should set default values for missing fields', () => {
      const schema = {
        version: '1.0',
        tables: [
          {
            name: 'users',
            fields: [{ name: 'id', type: 'uuid' }],
          },
        ],
      };

      const parsed = parser.parseFromString(JSON.stringify(schema), 'json');

      expect(parsed.locale).toBe('en-US');
      expect(parsed.outputFormat).toBe('json');
      expect(parsed.count).toBe(100);
    });

    it('should normalize table names to lowercase with underscores', () => {
      const schema = {
        version: '1.0',
        tables: [
          {
            name: 'UserAccounts',
            fields: [{ name: 'id', type: 'uuid' }],
          },
        ],
      };

      const parsed = parser.parseFromString(JSON.stringify(schema), 'json');

      expect(parsed.tables[0].name).toBe('useraccounts');
    });

    it('should throw error for table without fields', () => {
      const schema = {
        version: '1.0',
        tables: [
          {
            name: 'empty_table',
            fields: [],
          },
        ],
      };

      expect(() => {
        parser.parseFromString(JSON.stringify(schema), 'json');
      }).toThrow(`Table "empty_table" must have at least one field`);
    });
  });

  describe('validate', () => {
    it('should return valid for a correct schema', () => {
      const schema = {
        version: '1.0',
        tables: [
          {
            name: 'users',
            fields: [{ name: 'id', type: 'uuid' }],
          },
        ],
      };

      parser.parseFromString(JSON.stringify(schema), 'json');
      const result = parser.validate(schema as any);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect duplicate table names', () => {
      const schema = {
        version: '1.0',
        tables: [
          { name: 'users', fields: [{ name: 'id', type: 'uuid' }] },
          { name: 'users', fields: [{ name: 'id', type: 'uuid' }] },
        ],
      };

      parser.parseFromString(JSON.stringify(schema), 'json');
      const result = parser.validate(schema as any);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'DUPLICATE_TABLE')).toBe(true);
    });

    it('should detect invalid enum constraints', () => {
      const schema = {
        version: '1.0',
        tables: [
          {
            name: 'users',
            fields: [
              {
                name: 'status',
                type: 'string',
                constraints: { enum: 'not_an_array' },
              },
            ],
          },
        ],
      };

      parser.parseFromString(JSON.stringify(schema), 'json');
      const result = parser.validate(schema as any);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_ENUM')).toBe(true);
    });

    it('should detect invalid regex patterns', () => {
      const schema = {
        version: '1.0',
        tables: [
          {
            name: 'users',
            fields: [
              {
                name: 'code',
                type: 'string',
                constraints: { regex: '[invalid(' },
              },
            ],
          },
        ],
      };

      parser.parseFromString(JSON.stringify(schema), 'json');
      const result = parser.validate(schema as any);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_REGEX')).toBe(true);
    });

    it('should detect min greater than max', () => {
      const schema = {
        version: '1.0',
        tables: [
          {
            name: 'users',
            fields: [
              {
                name: 'age',
                type: 'integer',
                constraints: { min: 100, max: 10 },
              },
            ],
          },
        ],
      };

      parser.parseFromString(JSON.stringify(schema), 'json');
      const result = parser.validate(schema as any);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_MIN_MAX')).toBe(true);
    });

    it('should warn about unknown field types', () => {
      const schema = {
        version: '1.0',
        tables: [
          {
            name: 'users',
            fields: [
              { name: 'id', type: 'unknowntype' },
            ],
          },
        ],
      };

      parser.parseFromString(JSON.stringify(schema), 'json');
      const result = parser.validate(schema as any);

      expect(result.valid).toBe(true);
      expect(result.warnings.some((w) => w.code === 'UNKNOWN_FIELD_TYPE')).toBe(true);
    });
  });
});
