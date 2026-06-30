import pino from 'pino';

export class Logger {
  private logger: pino.Logger;
  private verbose: boolean;

  constructor(verbose: boolean = false) {
    this.verbose = verbose;
    this.logger = pino({
      level: verbose ? 'debug' : 'info',
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      },
    });
  }

  info(message: string, ...args: any[]): void {
    this.logger.info(message, ...args);
  }

  warn(message: string, ...args: any[]): void {
    this.logger.warn(message, ...args);
  }

  error(message: string, ...args: any[]): void {
    this.logger.error(message, ...args);
  }

  debug(message: string, ...args: any[]): void {
    if (this.verbose) {
      this.logger.debug(message, ...args);
    }
  }

  child(bindings: Record<string, unknown>): Logger {
    const childLogger = this.logger.child(bindings);
    const child = new Logger(this.verbose);
    child.logger = childLogger;
    return child;
  }
}

export default Logger;
