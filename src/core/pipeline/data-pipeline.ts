import { Readable, Transform } from 'stream';
import { Table, GeneratedRow, GenerationProgress, GenerationOptions, OutputFormat, SchemaVersion } from '../../types/schema';
import { GeneratorManager } from '../generator/generator-manager';
import { CSVAdapter } from '../../adapters/csv/csv-adapter';
import { JSONAdapter } from '../../adapters/json/json-adapter';
import { SQLAdapter } from '../../adapters/sql/sql-adapter';
import { Logger } from '../../utils/logger';

export interface PipelineOptions {
  schema: SchemaVersion;
  options: GenerationOptions;
  onProgress?: (progress: GenerationProgress) => void;
}

export class DataPipeline {
  private logger: Logger;
  private schema: SchemaVersion;
  private options: GenerationOptions;
  private generatorManager: GeneratorManager;
  private csvAdapter: CSVAdapter;
  private jsonAdapter: JSONAdapter;
  private sqlAdapter: SQLAdapter;

  constructor(pipelineOptions: PipelineOptions, generatorManager?: GeneratorManager) {
    this.logger = new Logger(pipelineOptions.options.verbose);
    this.schema = pipelineOptions.schema;
    this.options = pipelineOptions.options;
    this.generatorManager = generatorManager || new GeneratorManager({
      locale: this.schema.locale,
      verbose: this.options.verbose,
    });

    this.csvAdapter = new CSVAdapter(this.logger);
    this.jsonAdapter = new JSONAdapter(this.logger);
    this.sqlAdapter = new SQLAdapter(this.logger);
  }

  async generateAll(): Promise<Map<string, GeneratedRow[]>> {
    const results = new Map<string, GeneratedRow[]>();
    const totalTables = this.schema.tables.length;

    this.logger.info(`Starting data generation for ${totalTables} tables`);

    for (let tableIndex = 0; tableIndex < totalTables; tableIndex++) {
      const table = this.schema.tables[tableIndex];
      const count = table.rowCount || this.options.count || 100;

      this.logger.info(`Generating ${count} rows for table "${table.name}"`);

      const rows: GeneratedRow[] = [];
      const progressUpdate = Math.max(1, Math.floor(count / 10));

      for (let i = 0; i < count; i++) {
        const row = this.generateRow(table);
        rows.push(row);

        if (this.options.onProgress && (i + 1) % progressUpdate === 0) {
          const progress: GenerationProgress = {
            currentTable: table.name,
            currentRow: i + 1,
            totalRows: count,
            percentage: Math.round(((i + 1) / count) * 100),
          };
          this.options.onProgress(progress);
        }
      }

      results.set(table.name, rows);

      if (this.options.onProgress) {
        this.options.onProgress({
          currentTable: table.name,
          currentRow: count,
          totalRows: count,
          percentage: 100,
        });
      }

      this.logger.info(`Completed table "${table.name}": ${count} rows generated`);
    }

    return results;
  }

  generateRow(table: Table): GeneratedRow {
    const row: GeneratedRow = {};

    for (const field of table.fields) {
      row[field.name] = this.generatorManager.generateFieldValue(field);
    }

    if (table.relationships) {
      for (const rel of table.relationships) {
        if (rel.type === 'belongsTo' && rel.targetTable) {
          const fkValues = this.generatorManager.getForeignKeyMap()[rel.targetTable]?.[rel.foreignKey];
          if (fkValues && fkValues.length > 0) {
            row[rel.foreignKey] = fkValues[Math.floor(Math.random() * fkValues.length)];
          }
        }
      }
    }

    return row;
  }

  async writeToFile(data: Map<string, GeneratedRow[]>, outputPath: string, format?: OutputFormat): Promise<void> {
    const outputFormat = format || this.options.format || this.schema.outputFormat || 'json';

    if (data.size === 0) {
      throw new Error('No data to write');
    }

    const firstTable = data.keys().next().value;
    if (!firstTable) {
      throw new Error('No data to write');
    }
    const firstData = data.get(firstTable) || [];

    switch (outputFormat) {
      case 'csv':
        await this.csvAdapter.write(firstData, outputPath);
        break;
      case 'json':
        await this.jsonAdapter.write(firstData, outputPath);
        break;
      case 'sql':
        await this.sqlAdapter.write(firstData, outputPath, firstTable);
        break;
      default:
        throw new Error(`Unsupported output format: ${outputFormat}`);
    }
  }

  createReadableStream(tableName: string, count: number): Readable {
    const self = this;
    let currentRow = 0;

    return new Readable({
      objectMode: true,
      read() {
        if (currentRow < count) {
          const table = self.schema.tables.find((t) => t.name === tableName);
          if (table) {
            const row = self.generateRow(table);
            this.push(row);
            currentRow++;
          } else {
            this.push(null);
          }
        } else {
          this.push(null);
        }
      },
    });
  }

  createTransformStream(): Transform {
    return new Transform({
      objectMode: true,
      transform(row: GeneratedRow, encoding, callback) {
        callback(null, row);
      },
    });
  }

  createProgressTracker(): { stream: Transform; setTotal: (rows: number, table: string) => void } {
    let currentRow = 0;
    let totalRows = 0;
    let currentTable = '';

    const stream = new Transform({
      objectMode: true,
      transform(row: GeneratedRow, encoding, callback) {
        currentRow++;
        const progress: GenerationProgress = {
          currentTable,
          currentRow,
          totalRows,
          percentage: totalRows > 0 ? Math.round((currentRow / totalRows) * 100) : 0,
        };
        callback(null, { row, progress });
      },
    });

    return {
      stream,
      setTotal(rows: number, table: string) {
        totalRows = rows;
        currentTable = table;
        currentRow = 0;
      },
    };
  }
}

export default DataPipeline;
