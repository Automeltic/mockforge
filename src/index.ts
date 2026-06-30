import 'reflect-metadata';
import { CLI } from './cli/cli';
import { SchemaParser } from './core/parser/schema-parser';
import { GeneratorManager } from './core/generator/generator-manager';
import { DataPipeline } from './core/pipeline/data-pipeline';
import { PluginManager } from './plugins/plugin-manager';
import { FieldValidator } from './core/validators/field-validator';
import { CSVAdapter } from './adapters/csv/csv-adapter';
import { JSONAdapter } from './adapters/json/json-adapter';
import { SQLAdapter } from './adapters/sql/sql-adapter';
import { SequelizeAdapter } from './adapters/sequelize/sequelize-adapter';
import { PrismaAdapter } from './adapters/prisma/prisma-adapter';
import { Logger } from './utils/logger';

export {
  CLI,
  SchemaParser,
  GeneratorManager,
  DataPipeline,
  PluginManager,
  FieldValidator,
  CSVAdapter,
  JSONAdapter,
  SQLAdapter,
  SequelizeAdapter,
  PrismaAdapter,
  Logger,
};

export { SchemaVersion, Table, Field, FieldType, GeneratedRow, GenerationOptions, OutputFormat } from './types/schema';

async function main(): Promise<void> {
  const cli = new CLI();
  await cli.run(process.argv);
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
