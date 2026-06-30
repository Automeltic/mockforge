import { Table, GeneratedRow, SeedOptions } from '../../types/schema';
import { Logger } from '../../utils/logger';

export class PrismaAdapter {
  private logger: Logger;
  private connectionString?: string;
  private prisma?: any;

  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
  }

  async connect(connectionString: string): Promise<void> {
    this.connectionString = connectionString;

    try {
      const { PrismaClient } = await import('@prisma/client');
      this.prisma = new PrismaClient({
        datasources: {
          db: {
            url: connectionString,
          },
        },
      });
      await this.prisma.$connect();
      this.logger.info('Prisma connection established');
    } catch (error: any) {
      this.logger.error(`Failed to connect to database: ${error.message}`);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.prisma) {
      await this.prisma.$disconnect();
      this.logger.info('Prisma connection closed');
    }
  }

  async seed(table: Table, data: GeneratedRow[], options: SeedOptions = {}): Promise<number> {
    if (!this.prisma) {
      throw new Error('Not connected to database. Call connect() first.');
    }

    const modelName = this.capitalize(table.name);
    const modelKey = modelName.charAt(0).toLowerCase() + modelName.slice(1);

    try {
      if (options.dryRun) {
        this.logger.info(`[Dry Run] Would insert ${data.length} rows into "${table.name}"`);
        return data.length;
      }

      const model = this.prisma[modelKey];

      if (!model) {
        throw new Error(`Model "${modelName}" not found in Prisma schema`);
      }

      let count = 0;
      const chunkSize = 100;
      const chunks = this.chunkArray(data, chunkSize);

      for (const chunk of chunks) {
        await model.createMany({
          data: chunk,
          skipDuplicates: false,
        });
        count += chunk.length;
      }

      this.logger.info(`Seeded ${count} rows into table "${table.name}"`);
      return count;
    } catch (error: any) {
      this.logger.error(`Failed to seed table "${table.name}": ${error.message}`);
      throw error;
    }
  }

  async seedAll(tables: Table[], dataMap: Map<string, GeneratedRow[]>, options: SeedOptions = {}): Promise<Map<string, number>> {
    const results = new Map<string, number>();

    for (const table of tables) {
      const data = dataMap.get(table.name);
      if (data) {
        const count = await this.seed(table, data, options);
        results.set(table.name, count);
      }
    }

    return results;
  }

  async executeRaw(sql: string): Promise<void> {
    if (!this.prisma) {
      throw new Error('Not connected to database. Call connect() first.');
    }

    try {
      await this.prisma.$executeRawUnsafe(sql);
      this.logger.info('Raw SQL executed successfully');
    } catch (error: any) {
      this.logger.error(`Failed to execute raw SQL: ${error.message}`);
      throw error;
    }
  }

  private capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}

export default PrismaAdapter;
