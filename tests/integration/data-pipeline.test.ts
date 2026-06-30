import { DataPipeline } from '../../src/core/pipeline/data-pipeline';
import { SchemaVersion } from '../../src/types/schema';

describe('DataPipeline', () => {
  let schema: SchemaVersion;

  beforeEach(() => {
    schema = {
      version: '1.0',
      locale: 'en-US',
      outputFormat: 'json',
      count: 10,
      tables: [
        {
          name: 'users',
          rowCount: 10,
          fields: [
            { name: 'id', type: 'uuid' },
            { name: 'name', type: 'fullname' },
            { name: 'email', type: 'email' },
            { name: 'age', type: 'integer', constraints: { min: 18, max: 99 } },
          ],
        },
      ],
    };
  });

  describe('generateAll', () => {
    it('should generate data for all tables', async () => {
      const pipeline = new DataPipeline({
        schema,
        options: { count: 10 },
      });

      const result = await pipeline.generateAll();

      expect(result.has('users')).toBe(true);
      expect(result.get('users')!.length).toBe(10);
    });

    it('should generate valid row structure', async () => {
      const pipeline = new DataPipeline({
        schema,
        options: { count: 5 },
      });

      const result = await pipeline.generateAll();
      const rows = result.get('users')!;

      expect(rows[0]).toHaveProperty('id');
      expect(rows[0]).toHaveProperty('name');
      expect(rows[0]).toHaveProperty('email');
      expect(rows[0]).toHaveProperty('age');
    });

    it('should respect row count from schema', async () => {
      schema.tables[0].rowCount = 25;

      const pipeline = new DataPipeline({
        schema,
        options: {},
      });

      const result = await pipeline.generateAll();

      expect(result.get('users')!.length).toBe(25);
    });

    it('should call progress callback', async () => {
      const progressCalls: any[] = [];

      const pipeline = new DataPipeline({
        schema,
        options: {
          count: 10,
          onProgress: (progress) => {
            progressCalls.push(progress);
          },
        },
      });

      await pipeline.generateAll();

      expect(progressCalls.length).toBeGreaterThan(0);
    });
  });

  describe('generateRow', () => {
    it('should generate a single row', () => {
      const pipeline = new DataPipeline({
        schema,
        options: {},
      });

      const row = pipeline.generateRow(schema.tables[0]);

      expect(row).toHaveProperty('id');
      expect(row).toHaveProperty('name');
      expect(row).toHaveProperty('email');
      expect(row).toHaveProperty('age');
    });

    it('should generate age within constraints', () => {
      const pipeline = new DataPipeline({
        schema,
        options: {},
      });

      for (let i = 0; i < 10; i++) {
        const row = pipeline.generateRow(schema.tables[0]);
        const age = row.age as number;
        expect(age).toBeGreaterThanOrEqual(18);
        expect(age).toBeLessThanOrEqual(99);
      }
    });
  });

  describe('createReadableStream', () => {
    it('should create a readable stream', () => {
      const pipeline = new DataPipeline({
        schema,
        options: {},
      });

      const stream = pipeline.createReadableStream('users', 5);

      expect(stream).toBeDefined();
      expect(typeof stream.read).toBe('function');
    });
  });
});
