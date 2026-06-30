import { CSVAdapter } from '../../src/adapters/csv/csv-adapter';
import { JSONAdapter } from '../../src/adapters/json/json-adapter';
import { SQLAdapter } from '../../src/adapters/sql/sql-adapter';
import * as fs from 'fs';
import * as path from 'path';

describe('Adapters', () => {
  const testData = [
    { id: '1', name: 'John', email: 'john@example.com' },
    { id: '2', name: 'Jane', email: 'jane@example.com' },
    { id: '3', name: 'Bob', email: 'bob@example.com' },
  ];

  const testDir = './test-output';

  beforeAll(() => {
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }
  });

  afterAll(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true });
    }
  });

  describe('CSVAdapter', () => {
    let adapter: CSVAdapter;

    beforeEach(() => {
      adapter = new CSVAdapter(undefined, { header: true, quoted: true });
    });

    it('should write CSV data to file', async () => {
      const outputPath = path.join(testDir, 'test.csv');
      await adapter.write(testData, outputPath);

      expect(fs.existsSync(outputPath)).toBe(true);
      const content = fs.readFileSync(outputPath, 'utf-8');
      expect(content).toContain('"id"');
      expect(content).toContain('"name"');
      expect(content).toContain('"email"');
    });

    it('should write to buffer', async () => {
      const buffer = await adapter.writeToBuffer(testData);
      const content = buffer.toString();

      expect(content).toContain('"id"');
      expect(content).toContain('John');
    });

    it('should handle empty data', async () => {
      const outputPath = path.join(testDir, 'empty.csv');
      const data = [{ id: '1', name: 'test' }];
      await adapter.write(data, outputPath);
      const emptyAdapter = new CSVAdapter(undefined, { header: false });
      await emptyAdapter.write([], outputPath);

      expect(fs.existsSync(outputPath)).toBe(true);
    });
  });

  describe('JSONAdapter', () => {
    let adapter: JSONAdapter;

    beforeEach(() => {
      adapter = new JSONAdapter();
    });

    it('should write JSON data to file', async () => {
      const outputPath = path.join(testDir, 'test.json');
      await adapter.write(testData, outputPath);

      expect(fs.existsSync(outputPath)).toBe(true);
      const content = fs.readFileSync(outputPath, 'utf-8');
      const parsed = JSON.parse(content);

      expect(parsed).toHaveLength(3);
      expect(parsed[0].name).toBe('John');
    });

    it('should write to buffer', async () => {
      const buffer = await adapter.writeToBuffer(testData);
      const parsed = JSON.parse(buffer.toString());

      expect(parsed).toHaveLength(3);
    });

    it('should handle empty data', async () => {
      const outputPath = path.join(testDir, 'empty.json');
      await adapter.write([], outputPath);

      const content = fs.readFileSync(outputPath, 'utf-8');
      expect(content).toBe('[]');
    });
  });

  describe('SQLAdapter', () => {
    let adapter: SQLAdapter;

    beforeEach(() => {
      adapter = new SQLAdapter();
    });

    it('should write SQL insert statements to file', async () => {
      const outputPath = path.join(testDir, 'test.sql');
      await adapter.write(testData, outputPath, 'users');

      expect(fs.existsSync(outputPath)).toBe(true);
      const content = fs.readFileSync(outputPath, 'utf-8');

      expect(content).toContain('INSERT INTO');
      expect(content).toContain('"users"');
      expect(content).toContain('"id"');
      expect(content).toContain('John');
    });

    it('should write to buffer', async () => {
      const buffer = await adapter.writeToBuffer(testData, 'users');
      const content = buffer.toString();

      expect(content).toContain('INSERT INTO');
      expect(content).toContain('John');
    });

    it('should handle empty data', async () => {
      const outputPath = path.join(testDir, 'empty.sql');
      await adapter.write([], outputPath, 'users');

      const content = fs.readFileSync(outputPath, 'utf-8');
      expect(content).toContain('No data');
    });

    it('should escape SQL identifiers correctly', async () => {
      const data = [{ 'field with spaces': 'value' }];
      const buffer = await adapter.writeToBuffer(data, 'table name');
      const content = buffer.toString();

      expect(content).toContain('"field with spaces"');
    });

    it('should format values correctly', async () => {
      const data = [
        { name: "O'Brien", age: 30, active: true, balance: 100.50 },
      ];
      const buffer = await adapter.writeToBuffer(data, 'users');
      const content = buffer.toString();

      expect(content).toContain("O''Brien");
      expect(content).toContain('30');
      expect(content).toContain('TRUE');
      expect(content).toContain('100.5');
    });
  });
});
