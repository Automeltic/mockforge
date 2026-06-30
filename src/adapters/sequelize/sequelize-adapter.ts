import { Table, GeneratedRow, SeedOptions } from '../../types/schema';
import { Logger } from '../../utils/logger';

export class SequelizeAdapter {
  private logger: Logger;
  private connectionString?: string;
  private Sequelize?: any;
  private sequelizeInstance?: any;

  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
  }

  async connect(connectionString: string): Promise<void> {
    this.connectionString = connectionString;

    try {
      const { Sequelize } = await import('sequelize');
      this.Sequelize = Sequelize;
      this.sequelizeInstance = new Sequelize(connectionString, {
        logging: false,
      });
      await this.sequelizeInstance.authenticate();
      this.logger.info('Sequelize connection established');
    } catch (error: any) {
      this.logger.error(`Failed to connect to database: ${error.message}`);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.sequelizeInstance) {
      await this.sequelizeInstance.close();
      this.logger.info('Sequelize connection closed');
    }
  }

  async seed(table: Table, data: GeneratedRow[], options: SeedOptions = {}): Promise<number> {
    if (!this.sequelizeInstance) {
      throw new Error('Not connected to database. Call connect() first.');
    }

    const modelName = table.name.charAt(0).toUpperCase() + table.name.slice(1);
    const model = this.defineModel(modelName, table.fields);

    try {
      await model.sync({ force: false });
      const count = await model.bulkCreate(data, {
        validate: true,
        ignoreDuplicates: false,
      });
      this.logger.info(`Seeded ${count.length} rows into table "${table.name}"`);
      return count.length;
    } catch (error: any) {
      this.logger.error(`Failed to seed table "${table.name}": ${error.message}`);
      throw error;
    }
  }

  private defineModel(modelName: string, fields: Table['fields']): any {
    const attributes: Record<string, any> = {};

    for (const field of fields) {
      attributes[field.name] = this.getSequelizeType(field);
    }

    return this.sequelizeInstance.define(modelName, attributes, {
      tableName: modelName.toLowerCase(),
      timestamps: false,
    });
  }

  private getSequelizeType(field: Table['fields'][0]): any {
    const { type } = field;

    if (!this.Sequelize) {
      throw new Error('Sequelize not initialized');
    }

    const typeMapping: Record<string, any> = {
      string: this.Sequelize.STRING,
      text: this.Sequelize.TEXT,
      integer: this.Sequelize.INTEGER,
      float: this.Sequelize.FLOAT,
      boolean: this.Sequelize.BOOLEAN,
      date: this.Sequelize.DATEONLY,
      datetime: this.Sequelize.DATE,
      timestamp: this.Sequelize.BIGINT,
      uuid: this.Sequelize.UUID,
    };

    if (typeMapping[type]) {
      return typeMapping[type];
    }

    if (type === 'email' || type === 'firstname' || type === 'lastname' || type === 'fullname' ||
        type === 'address' || type === 'city' || type === 'state' || type === 'country' ||
        type === 'zipcode' || type === 'company' || type === 'url' || type === 'domain' ||
        type === 'ssn' || type === 'paragraph' || type === 'sentence' || type === 'word') {
      return this.Sequelize.STRING;
    }

    if (type === 'money' || type === 'currency') {
      return this.Sequelize.DECIMAL(10, 2);
    }

    return this.Sequelize.STRING;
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
}

export default SequelizeAdapter;
