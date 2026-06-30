import * as fs from 'fs';
import { GeneratedRow, GenerationProgress } from '../../types/schema';
import { Logger } from '../../utils/logger';

export class JSONAdapter {
  private logger: Logger;

  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
  }

  async write(data: GeneratedRow[], outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = fs.createWriteStream(outputPath);

      ws.on('error', (err) => {
        this.logger.error(`File write error: ${err.message}`);
        reject(err);
      });

      ws.on('finish', () => {
        this.logger.info(`JSON written to: ${outputPath}`);
        resolve();
      });

      if (data.length > 0) {
        ws.write('[\n');
        for (let i = 0; i < data.length; i++) {
          const json = JSON.stringify(data[i], null, 2);
          ws.write(json);
          if (i < data.length - 1) {
            ws.write(',\n');
          }
        }
        ws.write('\n]');
        ws.end();
      } else {
        ws.write('[]');
        ws.end();
      }
    });
  }

  writeStream(
    stream: NodeJS.WritableStream,
    data: GeneratedRow[],
    onProgress?: (progress: GenerationProgress) => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      let processed = 0;
      const total = data.length;

      stream.on('error', (err) => {
        this.logger.error(`Stream write error: ${err.message}`);
        reject(err);
      });

      stream.write('[\n');

      let isFirst = true;
      for (const row of data) {
        if (!isFirst) {
          stream.write(',\n');
        }
        isFirst = false;

        const json = JSON.stringify(row);
        stream.write(json);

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

      stream.write('\n]');
      stream.end(() => {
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
    const json = JSON.stringify(data, null, 2);
    return Buffer.from(json, 'utf-8');
  }
}

export default JSONAdapter;
