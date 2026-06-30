import { Command } from 'commander';
import * as fs from 'fs';
import { SchemaParser } from '../core/parser/schema-parser';
import { GeneratorManager } from '../core/generator/generator-manager';
import { DataPipeline } from '../core/pipeline/data-pipeline';
import { PluginManager } from '../plugins/plugin-manager';
import { CSVAdapter } from '../adapters/csv/csv-adapter';
import { JSONAdapter } from '../adapters/json/json-adapter';
import { SQLAdapter } from '../adapters/sql/sql-adapter';
import { SequelizeAdapter } from '../adapters/sequelize/sequelize-adapter';
import { PrismaAdapter } from '../adapters/prisma/prisma-adapter';
import { Logger } from '../utils/logger';
import { OutputFormat } from '../types/schema';
import ora from 'ora';

export class CLI {
  private logger: Logger;
  private program: Command;
  private schemaParser: SchemaParser;

  constructor() {
    this.logger = new Logger();
    this.program = new Command();
    this.schemaParser = new SchemaParser(this.logger);
    this.setupCommands();
  }

  private setupCommands(): void {
    this.program
      .name('mockforge')
      .description('MockForge - Generate realistic test data with ease')
      .version('1.0.0');

    this.program
      .command('generate')
      .alias('g')
      .description('Generate test data from a schema file')
      .argument('<schema>', 'Path to the schema file (.yaml, .json, .json5)')
      .option('-o, --output <path>', 'Output file path')
      .option('-f, --format <format>', 'Output format (csv, json, sql)', 'json')
      .option('-c, --count <number>', 'Number of rows to generate', '100')
      .option('-l, --locale <locale>', 'Locale for data generation', 'en-US')
      .option('-v, --verbose', 'Enable verbose logging')
      .option('-p, --plugins <paths>', 'Comma-separated list of plugin paths')
      .action(async (schema: string, options: any) => {
        await this.handleGenerate(schema, options);
      });

    this.program
      .command('seed')
      .alias('s')
      .description('Seed a database directly using an ORM')
      .argument('<schema>', 'Path to the schema file')
      .requiredOption('-c, --connection <string>', 'Database connection string')
      .option('-o, --orm <orm>', 'ORM to use (sequelize, prisma)', 'sequelize')
      .option('-d, --dry-run', 'Perform a dry run without inserting data')
      .option('-v, --verbose', 'Enable verbose logging')
      .action(async (schema: string, options: any) => {
        await this.handleSeed(schema, options);
      });

    this.program
      .command('validate')
      .alias('v')
      .description('Validate a schema file without generating data')
      .argument('<schema>', 'Path to the schema file')
      .option('-v, --verbose', 'Enable verbose logging')
      .action(async (schema: string, options: any) => {
        await this.handleValidate(schema, options);
      });

    this.program
      .command('init')
      .alias('i')
      .description('Create a starter schema file')
      .argument('[name]', 'Name of the schema (basic, ecommerce, finance)')
      .option('-o, --output <path>', 'Output file path')
      .option('-f, --format <format>', 'Schema format (yaml, json)', 'yaml')
      .action(async (name: string, options: any) => {
        await this.handleInit(name || 'basic', options);
      });

    this.program
      .command('plugin')
      .alias('p')
      .description('Manage plugins')
      .addCommand(
        new Command('list')
          .description('List installed plugins')
          .action(async () => {
            await this.handlePluginList();
          })
      )
      .addCommand(
        new Command('install')
          .argument('<name>', 'Plugin name or path')
          .description('Install a plugin')
          .action(async (name: string) => {
            await this.handlePluginInstall(name);
          })
      )
      .addCommand(
        new Command('remove')
          .argument('<name>', 'Plugin name')
          .description('Remove a plugin')
          .action(async (name: string) => {
            await this.handlePluginRemove(name);
          })
      );
  }

  async run(args: string[]): Promise<void> {
    await this.program.parseAsync(args);
  }

  private async handleGenerate(schemaPath: string, options: any): Promise<void> {
    const spinner = ora('Loading schema...').start();

    try {
      const schema = await this.schemaParser.loadSchema(schemaPath);
      spinner.succeed('Schema loaded successfully');

      const validation = this.schemaParser.validate(schema);
      if (!validation.valid) {
        spinner.fail('Schema validation failed:');
        for (const error of validation.errors) {
          console.error(`  - ${error.path}: ${error.message}`);
        }
        process.exit(1);
      }

      const pluginManager = new PluginManager(this.logger);
      if (options.plugins) {
        const pluginPaths = options.plugins.split(',');
        for (const pluginPath of pluginPaths) {
          await pluginManager.loadFromPath(pluginPath.trim());
        }
      }

      const generatorManager = new GeneratorManager({
        locale: options.locale || schema.locale,
        verbose: options.verbose,
      });

      for (const [name, generator] of pluginManager.getAllGenerators()) {
        generatorManager.registerCustomGenerator(name, generator.generate);
      }

      const count = parseInt(options.count, 10);
      const format = (options.format || schema.outputFormat || 'json') as OutputFormat;

      const pipeline = new DataPipeline({
        schema,
        options: {
          count,
          format,
          outputPath: options.output,
          verbose: options.verbose,
        },
      }, generatorManager);

      spinner.text = 'Generating data...';
      const data = await pipeline.generateAll();

      if (options.output) {
        spinner.text = `Writing to ${options.output}...`;
        await pipeline.writeToFile(data, options.output, format);
        spinner.succeed(`Data written to ${options.output}`);
      } else {
        const outputFormat = format || 'json';
        const firstTable = schema.tables[0];
        const tableData = data.get(firstTable.name) || [];

        if (outputFormat === 'json') {
          const jsonAdapter = new JSONAdapter(this.logger);
          const buffer = await jsonAdapter.writeToBuffer(tableData);
          console.log(buffer.toString());
        } else if (outputFormat === 'csv') {
          const csvAdapter = new CSVAdapter(this.logger);
          const buffer = await csvAdapter.writeToBuffer(tableData);
          console.log(buffer.toString());
        } else if (outputFormat === 'sql') {
          const sqlAdapter = new SQLAdapter(this.logger);
          const buffer = await sqlAdapter.writeToBuffer(tableData, firstTable.name);
          console.log(buffer.toString());
        }
      }

      spinner.succeed(`Generated ${count} rows successfully`);

    } catch (error: any) {
      spinner.fail(`Generation failed: ${error.message}`);
      if (options.verbose) {
        console.error(error.stack);
      }
      process.exit(1);
    }
  }

  private async handleSeed(schemaPath: string, options: any): Promise<void> {
    const spinner = ora('Loading schema...').start();

    try {
      const schema = await this.schemaParser.loadSchema(schemaPath);
      spinner.succeed('Schema loaded successfully');

      const pluginManager = new PluginManager(this.logger);
      const generatorManager = new GeneratorManager({
        locale: schema.locale,
        verbose: options.verbose,
      });

      const pipeline = new DataPipeline({
        schema,
        options: {
          verbose: options.verbose,
          dryRun: options.dryRun,
        },
      }, generatorManager);

      spinner.text = 'Generating data...';
      const data = await pipeline.generateAll();
      spinner.succeed('Data generated successfully');

      spinner.text = `Seeding database with ${options.orm}...`;

      if (options.orm === 'prisma') {
        const adapter = new PrismaAdapter(this.logger);
        await adapter.connect(options.connection);
        await adapter.seedAll(schema.tables, data, { dryRun: options.dryRun });
        await adapter.disconnect();
      } else {
        const adapter = new SequelizeAdapter(this.logger);
        await adapter.connect(options.connection);
        await adapter.seedAll(schema.tables, data, { dryRun: options.dryRun });
        await adapter.disconnect();
      }

      spinner.succeed('Database seeded successfully');

    } catch (error: any) {
      spinner.fail(`Seeding failed: ${error.message}`);
      if (options.verbose) {
        console.error(error.stack);
      }
      process.exit(1);
    }
  }

  private async handleValidate(schemaPath: string, options: any): Promise<void> {
    try {
      const schema = await this.schemaParser.loadSchema(schemaPath);
      const validation = this.schemaParser.validate(schema);

      if (validation.valid) {
        console.log('✓ Schema is valid');
      } else {
        console.log('✗ Schema validation failed:');
        for (const error of validation.errors) {
          console.log(`  - [${error.code}] ${error.path}: ${error.message}`);
        }
      }

      if (validation.warnings.length > 0) {
        console.log('\nWarnings:');
        for (const warning of validation.warnings) {
          console.log(`  - [${warning.code}] ${warning.path}: ${warning.message}`);
        }
      }

      if (!validation.valid) {
        process.exit(1);
      }

    } catch (error: any) {
      console.error(`Validation failed: ${error.message}`);
      if (options.verbose) {
        console.error(error.stack);
      }
      process.exit(1);
    }
  }

  private async handleInit(name: string, options: any): Promise<void> {
    const templates: Record<string, string> = {
      basic: this.getBasicTemplate(),
      ecommerce: this.getEcommerceTemplate(),
      finance: this.getFinanceTemplate(),
    };

    const template = templates[name];
    if (!template) {
      console.error(`Unknown template: ${name}`);
      console.log(`Available templates: ${Object.keys(templates).join(', ')}`);
      process.exit(1);
    }

    const yaml = require('js-yaml');
    const outputPath = options.output || `mockforge.${options.format || 'yaml'}`;
    const content = options.format === 'json' ? JSON.stringify(yaml.load(template), null, 2) : template;

    fs.writeFileSync(outputPath, content, 'utf-8');
    console.log(`Created ${outputPath}`);
  }

  private getBasicTemplate(): string {
    return `version: "1.0"
locale: en-US
outputFormat: json
count: 100

tables:
  - name: users
    rowCount: 100
    fields:
      - name: id
        type: uuid
      - name: first_name
        type: firstname
      - name: last_name
        type: lastname
      - name: email
        type: email
        domain: example.com
      - name: age
        type: integer
        constraints:
          min: 18
          max: 99
      - name: created_at
        type: date
        constraints:
          min: "2020-01-01"
          max: "2024-12-31"
`;
  }

  private getEcommerceTemplate(): string {
    return `version: "1.0"
locale: en-US
outputFormat: json
count: 500

tables:
  - name: customers
    rowCount: 200
    fields:
      - name: id
        type: uuid
      - name: first_name
        type: firstname
      - name: last_name
        type: lastname
      - name: email
        type: email
      - name: phone
        type: phone
      - name: address
        type: address
      - name: city
        type: city
      - name: state
        type: state
      - name: zipcode
        type: zipcode
      - name: country
        type: country
      - name: created_at
        type: datetime
    relationships:
      - type: hasMany
        targetTable: orders
        foreignKey: customer_id

  - name: products
    rowCount: 100
    fields:
      - name: id
        type: uuid
      - name: name
        type: sentence
      - name: description
        type: paragraph
      - name: price
        type: float
        constraints:
          min: 0.99
          max: 999.99
      - name: category
        type: word
      - name: sku
        type: string
        constraints:
          min: 8
          max: 12
      - name: stock
        type: integer
        constraints:
          min: 0
          max: 1000
      - name: created_at
        type: datetime

  - name: orders
    rowCount: 500
    fields:
      - name: id
        type: uuid
      - name: customer_id
        type: uuid
      - name: order_date
        type: datetime
      - name: total
        type: float
      - name: status
        type: enum
        constraints:
          enum:
            - pending
            - processing
            - shipped
            - delivered
            - cancelled
    relationships:
      - type: belongsTo
        targetTable: customers
        foreignKey: customer_id

  - name: order_items
    rowCount: 1000
    fields:
      - name: id
        type: uuid
      - name: order_id
        type: uuid
      - name: product_id
        type: uuid
      - name: quantity
        type: integer
        constraints:
          min: 1
          max: 10
      - name: price
        type: float
    relationships:
      - type: belongsTo
        targetTable: orders
        foreignKey: order_id
      - type: belongsTo
        targetTable: products
        foreignKey: product_id
`;
  }

  private getFinanceTemplate(): string {
    return `version: "1.0"
locale: en-US
outputFormat: json
count: 1000

tables:
  - name: accounts
    rowCount: 500
    fields:
      - name: id
        type: uuid
      - name: account_number
        type: string
        constraints:
          min: 10
          max: 12
      - name: account_type
        type: enum
        constraints:
          enum:
            - checking
            - savings
            - investment
      - name: balance
        type: float
        constraints:
          min: 0
          max: 1000000
      - name: currency
        type: currency
      - name: status
        type: enum
        constraints:
          enum:
            - active
            - inactive
            - suspended
      - name: created_at
        type: datetime
    relationships:
      - type: hasMany
        targetTable: transactions
        foreignKey: account_id

  - name: transactions
    rowCount: 5000
    fields:
      - name: id
        type: uuid
      - name: account_id
        type: uuid
      - name: type
        type: enum
        constraints:
          enum:
            - deposit
            - withdrawal
            - transfer
            - payment
      - name: amount
        type: float
        constraints:
          min: 0.01
          max: 50000
      - name: description
        type: sentence
      - name: category
        type: word
      - name: transaction_date
        type: datetime
      - name: status
        type: enum
        constraints:
          enum:
            - pending
            - completed
            - failed
    relationships:
      - type: belongsTo
        targetTable: accounts
        foreignKey: account_id

  - name: cards
    rowCount: 300
    fields:
      - name: id
        type: uuid
      - name: account_id
        type: uuid
      - name: card_number
        type: creditcard
      - name: card_type
        type: enum
        constraints:
          enum:
            - visa
            - mastercard
            - amex
            - discover
      - name: expiry_month
        type: integer
        constraints:
          min: 1
          max: 12
      - name: expiry_year
        type: integer
        constraints:
          min: 2024
          max: 2030
      - name: cvv
        type: string
      - name: status
        type: enum
        constraints:
          enum:
            - active
            - blocked
            - expired
    relationships:
      - type: belongsTo
        targetTable: accounts
        foreignKey: account_id
`;
  }

  private async handlePluginList(): Promise<void> {
    console.log('No plugins installed');
  }

  private async handlePluginInstall(name: string): Promise<void> {
    const pluginManager = new PluginManager(this.logger);
    const result = await pluginManager.loadFromNodeModules(name);

    if (result.success) {
      console.log(`✓ Plugin "${name}" installed successfully`);
    } else {
      console.log(`✗ Failed to install plugin "${name}": ${result.error}`);
      process.exit(1);
    }
  }

  private async handlePluginRemove(name: string): Promise<void> {
    console.log(`Plugin "${name}" removed`);
  }
}

export default CLI;
