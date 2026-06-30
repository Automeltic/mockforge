import inquirer from 'inquirer';
import * as fs from 'fs';
import { Logger } from '../utils/logger';
import { FieldType } from '../types/schema';

export class InteractiveMode {
  private logger: Logger;

  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
  }

  async start(): Promise<void> {
    console.log('\n=== MockForge Interactive Mode ===\n');
    console.log('Let\'s create your schema step by step.\n');

    const schema = await this.collectSchemaInfo();

    const outputPath = await this.promptOutputPath();
    const format = await this.promptFormat();

    const schemaContent = this.generateSchemaContent(schema, format);
    fs.writeFileSync(outputPath, schemaContent, 'utf-8');

    console.log(`\n✓ Schema created successfully at: ${outputPath}`);
  }

  private async collectSchemaInfo(): Promise<any> {
    const basicInfo = await this.promptBasicInfo();
    const tables = await this.promptTables();

    return {
      version: '1.0',
      locale: basicInfo.locale,
      outputFormat: 'json',
      count: parseInt(basicInfo.count, 10),
      tables,
    };
  }

  private async promptBasicInfo(): Promise<any> {
    return inquirer.prompt([
      {
        type: 'input',
        name: 'schemaName',
        message: 'Schema name (e.g., my-schema):',
        default: 'my-schema',
        validate: (input: string) => input.length > 0 || 'Schema name is required',
      },
      {
        type: 'list',
        name: 'locale',
        message: 'Select locale:',
        choices: ['en-US', 'en-GB', 'de-DE', 'fr-FR', 'es-ES', 'it-IT', 'ja-JP', 'zh-CN'],
        default: 'en-US',
      },
      {
        type: 'input',
        name: 'count',
        message: 'Default row count per table:',
        default: '100',
        validate: (input: string) => {
          const num = parseInt(input, 10);
          return !isNaN(num) && num > 0 || 'Must be a positive number';
        },
      },
    ]);
  }

  private async promptTables(): Promise<any[]> {
    const tables: any[] = [];
    let addMoreTables = true;

    while (addMoreTables) {
      const table = await this.promptTable();
      tables.push(table);

      const { addMore } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'addMore',
          message: 'Add another table?',
          default: false,
        },
      ]);

      addMoreTables = addMore;
    }

    return tables;
  }

  private async promptTable(): Promise<any> {
    const { tableName } = await inquirer.prompt([
      {
        type: 'input',
        name: 'tableName',
        message: 'Table name:',
        validate: (input: string) => {
          if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(input)) {
            return 'Table name must start with a letter and contain only letters, numbers, and underscores';
          }
          return true;
        },
      },
    ]);

    const fields = await this.promptFields(tableName);

    const { addRelationships } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'addRelationships',
        message: 'Add relationships to this table?',
        default: false,
      },
    ]);

    const relationships = addRelationships ? await this.promptRelationships(tableName) : [];

    const { rowCount } = await inquirer.prompt([
      {
        type: 'input',
        name: 'rowCount',
        message: 'Number of rows for this table:',
        default: '100',
        validate: (input: string) => {
          const num = parseInt(input, 10);
          return !isNaN(num) && num > 0 || 'Must be a positive number';
        },
      },
    ]);

    return {
      name: tableName,
      fields,
      relationships,
      rowCount: parseInt(rowCount, 10),
    };
  }

  private async promptFields(tableName: string): Promise<any[]> {
    const fields: any[] = [];
    let addMoreFields = true;

    while (addMoreFields) {
      const field = await this.promptField();
      fields.push(field);

      const { addMore } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'addMore',
          message: `Add another field to ${tableName}?`,
          default: false,
        },
      ]);

      addMoreFields = addMore;
    }

    return fields;
  }

  private async promptField(): Promise<any> {
    const fieldTypes: { name: string; value: FieldType }[] = [
      { name: 'UUID', value: 'uuid' },
      { name: 'Integer', value: 'integer' },
      { name: 'Float', value: 'float' },
      { name: 'Boolean', value: 'boolean' },
      { name: 'String', value: 'string' },
      { name: 'Text', value: 'text' },
      { name: 'First Name', value: 'firstname' },
      { name: 'Last Name', value: 'lastname' },
      { name: 'Full Name', value: 'fullname' },
      { name: 'Email', value: 'email' },
      { name: 'Phone', value: 'phone' },
      { name: 'Date', value: 'date' },
      { name: 'DateTime', value: 'datetime' },
      { name: 'Address', value: 'address' },
      { name: 'City', value: 'city' },
      { name: 'State', value: 'state' },
      { name: 'Country', value: 'country' },
      { name: 'Zip Code', value: 'zipcode' },
      { name: 'Company', value: 'company' },
      { name: 'URL', value: 'url' },
      { name: 'Paragraph', value: 'paragraph' },
      { name: 'Sentence', value: 'sentence' },
      { name: 'SSN', value: 'ssn' },
      { name: 'Credit Card', value: 'creditcard' },
      { name: 'Currency', value: 'currency' },
    ];

    const { fieldName, fieldType } = await inquirer.prompt([
      {
        type: 'input',
        name: 'fieldName',
        message: 'Field name:',
        validate: (input: string) => {
          if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(input)) {
            return 'Field name must start with a letter and contain only letters, numbers, and underscores';
          }
          return true;
        },
      },
      {
        type: 'list',
        name: 'fieldType',
        message: 'Field type:',
        choices: fieldTypes,
      },
    ]);

    const field: any = {
      name: fieldName,
      type: fieldType,
    };

    const { addConstraints } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'addConstraints',
        message: 'Add constraints to this field?',
        default: false,
      },
    ]);

    if (addConstraints) {
      field.constraints = await this.promptConstraints(fieldType);
    }

    return field;
  }

  private async promptConstraints(fieldType: FieldType): Promise<any> {
    const constraints: any = {};

    if (['integer', 'float', 'age', 'string', 'text'].includes(fieldType)) {
      const { hasMin } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'hasMin',
          message: 'Add minimum value?',
          default: false,
        },
      ]);

      if (hasMin) {
        const { min } = await inquirer.prompt([
          {
            type: 'input',
            name: 'min',
            message: 'Minimum value:',
            validate: (input: string) => {
              const num = parseInt(input, 10);
              return !isNaN(num) || 'Must be a valid number';
            },
          },
        ]);
        constraints.min = parseInt(min, 10);
      }

      const { hasMax } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'hasMax',
          message: 'Add maximum value?',
          default: false,
        },
      ]);

      if (hasMax) {
        const { max } = await inquirer.prompt([
          {
            type: 'input',
            name: 'max',
            message: 'Maximum value:',
            validate: (input: string) => {
              const num = parseInt(input, 10);
              return !isNaN(num) || 'Must be a valid number';
            },
          },
        ]);
        constraints.max = parseInt(max, 10);
      }
    }

    const { hasEnum } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'hasEnum',
        message: 'Add enum values?',
        default: false,
      },
    ]);

    if (hasEnum) {
      const { enumValues } = await inquirer.prompt([
        {
          type: 'input',
          name: 'enumValues',
          message: 'Enum values (comma-separated):',
        },
      ]);
      constraints.enum = enumValues.split(',').map((v: string) => v.trim());
    }

    const { hasRegex } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'hasRegex',
        message: 'Add regex pattern?',
        default: false,
      },
    ]);

    if (hasRegex) {
      const { regex } = await inquirer.prompt([
        {
          type: 'input',
          name: 'regex',
          message: 'Regex pattern:',
        },
      ]);
      constraints.regex = regex;
    }

    const { isRequired } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'isRequired',
        message: 'Is this field required?',
        default: true,
      },
    ]);
    constraints.required = isRequired;

    return constraints;
  }

  private async promptRelationships(tableName: string): Promise<any[]> {
    const relationships: any[] = [];
    let addMoreRels = true;

    while (addMoreRels) {
      const { relType } = await inquirer.prompt([
        {
          type: 'list',
          name: 'relType',
          message: 'Relationship type:',
          choices: ['hasMany', 'belongsTo', 'hasOne'],
        },
      ]);

      const { targetTable } = await inquirer.prompt([
        {
          type: 'input',
          name: 'targetTable',
          message: 'Target table name:',
        },
      ]);

      const { foreignKey } = await inquirer.prompt([
        {
          type: 'input',
          name: 'foreignKey',
          message: 'Foreign key field name:',
          default: `${tableName}_id`,
        },
      ]);

      relationships.push({
        type: relType,
        targetTable,
        foreignKey,
      });

      const { addMore } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'addMore',
          message: 'Add another relationship?',
          default: false,
        },
      ]);

      addMoreRels = addMore;
    }

    return relationships;
  }

  private async promptOutputPath(): Promise<string> {
    const { outputPath } = await inquirer.prompt([
      {
        type: 'input',
        name: 'outputPath',
        message: 'Output file path for the schema:',
        default: 'mockforge.yaml',
      },
    ]);

    return outputPath;
  }

  private async promptFormat(): Promise<string> {
    const { format } = await inquirer.prompt([
      {
        type: 'list',
        name: 'format',
        message: 'Schema format:',
        choices: ['yaml', 'json'],
        default: 'yaml',
      },
    ]);

    return format;
  }

  private generateSchemaContent(schema: any, format: string): string {
    if (format === 'json') {
      return JSON.stringify(schema, null, 2);
    }

    const tablesYaml = schema.tables.map((table: any) => {
      let tableStr = `  - name: ${table.name}\n`;
      tableStr += `    rowCount: ${table.rowCount}\n`;
      tableStr += '    fields:\n';

      for (const field of table.fields) {
        tableStr += `      - name: ${field.name}\n`;
        tableStr += `        type: ${field.type}\n`;

        if (field.constraints) {
          if (field.constraints.min !== undefined || field.constraints.max !== undefined) {
            tableStr += '        constraints:\n';
            if (field.constraints.min !== undefined) {
              tableStr += `          min: ${field.constraints.min}\n`;
            }
            if (field.constraints.max !== undefined) {
              tableStr += `          max: ${field.constraints.max}\n`;
            }
          }
          if (field.constraints.enum) {
            tableStr += '        constraints:\n';
            tableStr += '          enum:\n';
            for (const val of field.constraints.enum) {
              tableStr += `            - ${val}\n`;
            }
          }
          if (field.constraints.regex) {
            tableStr += '        constraints:\n';
            tableStr += `          regex: "${field.constraints.regex}"\n`;
          }
        }
      }

      if (table.relationships && table.relationships.length > 0) {
        tableStr += '    relationships:\n';
        for (const rel of table.relationships) {
          tableStr += `      - type: ${rel.type}\n`;
          tableStr += `        targetTable: ${rel.targetTable}\n`;
          tableStr += `        foreignKey: ${rel.foreignKey}\n`;
        }
      }

      return tableStr;
    }).join('\n');

    const content = `version: "${schema.version}"
locale: ${schema.locale}
outputFormat: ${schema.outputFormat}
count: ${schema.count}

tables:
${tablesYaml}
`;

    return content;
  }
}

export default InteractiveMode;
