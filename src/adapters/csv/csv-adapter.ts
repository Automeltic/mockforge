import { Writable, PassThrough } from 'stream';
import { stringify } from 'csv-stringify';
import * as fs from 'fs';
import * as path from 'path';
import { GeneratedRow, GenerationProgress } from '../../types/schema';
import { Logger } from '../../utils/logger';

export interface CSVAdapterOptions {
  delimiter?: string;
  header?: boolean;
  quoted?: boolean;
}

export class CSVAdapter {
  private logger: Logger;
  private options: CSVAdapterOptions;

  constructor(logger?: Logger, options: CSVAdapterOptions = {}) {
    this.logger = logger || new Logger();
    this.options = {
      delimiter: options.delimiter ?? ',',
      header: options.header ?? true,
      quoted: options.quoted ?? true,
    };
  }

  async write(data: GeneratedRow[], outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = fs.createWriteStream(outputPath);
      const stringifier = stringify({
        delimiter: this.options.delimiter!,
        header: this.options.header!,
        quoted: this.options.quoted!,
      });

      stringifier.on('error', (err) => {
        this.logger.error(`CSV stringifier error: ${err.message}`);
        reject(err);
      });

      ws.on('error', (err) => {
        this.logger.error(`File write error: ${err.message}`);
        reject(err);
      });

      ws.on('finish', () => {
        this.logger.info(`CSV written to: ${outputPath}`);
        resolve();
      });

      if (data.length > 0) {
        stringifier.pipe(ws);
        for (const row of data) {
          stringifier.write(row);
        }
        stringifier.end();
      } else {
        if (this.options.header) {
          ws.end();
        } else {
          ws.end();
        }
        resolve();
      }
    });
  }

  writeStream(
    stream: NodeJS.WritableStream,
    data: GeneratedRow[],
    onProgress?: (progress: GenerationProgress) => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const stringifier = stringify({
        delimiter: this.options.delimiter!,
        header: this.options.header!,
        quoted: this.options.quoted!,
      });

      stringifier.on('error', (err) => {
        this.logger.error(`CSV stringifier error: ${err.message}`);
        reject(err);
      });

      stringifier.pipe(stream);

      let processed = 0;
      const total = data.length;

      for (const row of data) {
        stringifier.write(row);
        processed++;

        if (onProgress && processed % 100 === 0) {
          onProgress({
            currentTable: '',
            currentRow: processed,
            totalRows: total,
            percentage: Math.round((processed / total) * 100),
          });
        }
      }

      stringifier.end(() => {
        if (onProgress) {
          onProgress({
            currentTable: '',
            currentRow: total,
            totalRows: total,
            percentage: 100,
          });
        }
        resolve();
      });
    });
  }

  async writeToBuffer(data: GeneratedRow[]): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      const stringifier = stringify({
        delimiter: this.options.delimiter!,
        header: this.options.header!,
        quoted: this.options.quoted!,
      });

      stringifier.on('data', (chunk: Buffer) => {
        chunks.push(chunk);
      });

      stringifier.on('error', (err) => {
        reject(err);
      });

      stringifier.on('end', () => {
        resolve(Buffer.concat(chunks));
      });

      for (const row of data) {
        stringifier.write(row);
      }
      stringifier.end();
    });
  }
}

export default CSVAdapter;
