import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import * as json5 from 'json5';
import {
  SchemaVersion,
  Table,
  Field,
  FieldType,
  Relationship,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  OutputFormat,
} from '../../types/schema';
import { Logger } from '../../utils/logger';

export class SchemaParser {
  private logger: Logger;
  private knownTypes: Set<FieldType>;

  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
    this.knownTypes = new Set<FieldType>([
      'string', 'text', 'firstname', 'lastname', 'fullname', 'email',
      'phone', 'uuid', 'integer', 'float', 'boolean', 'date', 'datetime',
      'timestamp', 'between', 'address', 'city', 'state', 'country',
      'zipcode', 'company', 'url', 'color', 'hexColor', 'domain', 'ip',
      'ipv4', 'ipv6', 'useragent', 'creditcard', 'currency', 'money',
      'paragraph', 'sentence', 'word', 'words', 'ssn', 'avatar', 'gender',
      'age', 'genderize', 'hammertime', 'university', 'latitude', 'longitude',
      '自制', 'custom'
    ]);
  }

  async loadSchema(schemaPath: string): Promise<SchemaVersion> {
    this.logger.info(`Loading schema from: ${schemaPath}`);

    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema file not found: ${schemaPath}`);
    }

    const ext = path.extname(schemaPath).toLowerCase();
    const content = fs.readFileSync(schemaPath, 'utf-8');

    let schema: SchemaVersion;

    switch (ext) {
      case '.yaml':
      case '.yml':
        schema = yaml.load(content) as SchemaVersion;
        break;
      case '.json':
        schema = JSON.parse(content) as SchemaVersion;
        break;
      case '.json5':
        schema = json5.parse(content) as SchemaVersion;
        break;
      default:
        throw new Error(`Unsupported schema format: ${ext}. Supported formats: .yaml, .yml, .json, .json5`);
    }

    this.normalizeSchema(schema);
    return schema;
  }

  normalizeSchema(schema: SchemaVersion): void {
    if (!schema.version) {
      schema.version = '1.0';
    }

    if (!schema.locale) {
      schema.locale = 'en-US';
    }

    if (!schema.outputFormat) {
      schema.outputFormat = 'json';
    }

    if (!schema.count) {
      schema.count = 100;
    }

    if (!schema.tables || schema.tables.length === 0) {
      throw new Error('Schema must contain at least one table');
    }

    for (const table of schema.tables) {
      this.normalizeTable(table);
    }
  }

  private normalizeTable(table: Table): void {
    if (!table.name || table.name.trim() === '') {
      throw new Error('Table must have a name');
    }

    table.name = table.name.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');

    if (!table.fields || table.fields.length === 0) {
      throw new Error(`Table "${table.name}" must have at least one field`);
    }

    for (const field of table.fields) {
      this.normalizeField(field);
    }

    if (table.relationships) {
      for (const rel of table.relationships) {
        this.normalizeRelationship(rel, table);
      }
    }

    if (!table.rowCount) {
      table.rowCount = 100;
    }
  }

  private normalizeField(field: Field): void {
    if (!field.name || field.name.trim() === '') {
      throw new Error('Field must have a name');
    }

    field.name = field.name.trim().replace(/[^a-zA-Z0-9_]/g, '_');

    if (!field.type) {
      field.type = 'string';
    }

    if (field.constraints) {
      if (typeof field.constraints.min === 'string') {
        const parsed = Number(field.constraints.min);
        if (!isNaN(parsed)) field.constraints.min = parsed;
      }
      if (typeof field.constraints.max === 'string') {
        const parsed = Number(field.constraints.max);
        if (!isNaN(parsed)) field.constraints.max = parsed;
      }
      if (field.constraints.required === undefined) {
        field.constraints.required = true;
      }
    }
  }

  private normalizeRelationship(rel: Relationship, table: Table): void {
    if (!rel.type || !['hasMany', 'belongsTo', 'hasOne'].includes(rel.type)) {
      throw new Error(`Invalid relationship type: ${rel.type}`);
    }

    if (!rel.targetTable) {
      throw new Error(`Relationship targetTable is required`);
    }

    if (!rel.foreignKey) {
      rel.foreignKey = `${table.name}_id`;
    }

    if (rel.type === 'belongsTo' && !rel.sourceKey) {
      rel.sourceKey = 'id';
    }
  }

  validate(schema: SchemaVersion): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];
    const tableNames = new Set<string>();
    const fieldPaths = new Map<string, Set<string>>();

    if (!schema.version) {
      errors.push({
        path: 'version',
        message: 'Schema version is required',
        code: 'MISSING_VERSION',
      });
    }

    if (schema.outputFormat && !['csv', 'json', 'sql', 'sequelize', 'prisma'].includes(schema.outputFormat)) {
      errors.push({
        path: 'outputFormat',
        message: `Invalid output format: ${schema.outputFormat}`,
        code: 'INVALID_OUTPUT_FORMAT',
      });
    }

    if (!schema.tables || schema.tables.length === 0) {
      errors.push({
        path: 'tables',
        message: 'At least one table is required',
        code: 'NO_TABLES',
      });
    }

    for (const table of schema.tables || []) {
      if (tableNames.has(table.name)) {
        errors.push({
          path: `tables.${table.name}`,
          message: `Duplicate table name: ${table.name}`,
          code: 'DUPLICATE_TABLE',
        });
      }
      tableNames.add(table.name);
      fieldPaths.set(table.name, new Set());

      if (!table.fields || table.fields.length === 0) {
        errors.push({
          path: `tables.${table.name}`,
          message: `Table "${table.name}" must have at least one field`,
          code: 'NO_FIELDS',
        });
      }

      const fieldNames = new Set<string>();
      for (const field of table.fields || []) {
        const fieldPath = `${table.name}.${field.name}`;
        fieldPaths.get(table.name)!.add(field.name);

        if (fieldNames.has(field.name)) {
          errors.push({
            path: fieldPath,
            message: `Duplicate field name: ${field.name}`,
            code: 'DUPLICATE_FIELD',
          });
        }
        fieldNames.add(field.name);

        if (!this.knownTypes.has(field.type) && field.type !== 'custom') {
          warnings.push({
            path: fieldPath,
            message: `Unknown field type: ${field.type}. This may require a custom generator.`,
            code: 'UNKNOWN_FIELD_TYPE',
          });
        }

        if (field.constraints?.enum && !Array.isArray(field.constraints.enum)) {
          errors.push({
            path: fieldPath,
            message: 'Enum constraint must be an array',
            code: 'INVALID_ENUM',
          });
        }

        if (field.constraints?.regex) {
          try {
            new RegExp(field.constraints.regex);
          } catch {
            errors.push({
              path: fieldPath,
              message: `Invalid regex pattern: ${field.constraints.regex}`,
              code: 'INVALID_REGEX',
            });
          }
        }

        if (field.constraints?.min !== undefined && field.constraints?.max !== undefined) {
          const min = field.constraints.min;
          const max = field.constraints.max;
          if (typeof min === 'number' && typeof max === 'number' && min > max) {
            errors.push({
              path: fieldPath,
              message: `Min value (${min}) cannot be greater than max value (${max})`,
              code: 'INVALID_MIN_MAX',
            });
          }
        }
      }

      for (const rel of table.relationships || []) {
        if (!tableNames.has(rel.targetTable)) {
          errors.push({
            path: `tables.${table.name}.relationships`,
            message: `Relationship target table "${rel.targetTable}" does not exist`,
            code: 'INVALID_RELATIONSHIP_TARGET',
          });
        }

        const targetFields = fieldPaths.get(rel.targetTable);
        if (targetFields && !targetFields.has(rel.foreignKey)) {
          errors.push({
            path: `tables.${table.name}.relationships`,
            message: `Foreign key "${rel.foreignKey}" does not exist in target table "${rel.targetTable}"`,
            code: 'INVALID_FOREIGN_KEY',
          });
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  parseFromString(content: string, format: 'yaml' | 'json' | 'json5'): SchemaVersion {
    let schema: SchemaVersion;

    switch (format) {
      case 'yaml':
        schema = yaml.load(content) as SchemaVersion;
        break;
      case 'json':
        schema = JSON.parse(content) as SchemaVersion;
        break;
      case 'json5':
        schema = json5.parse(content) as SchemaVersion;
        break;
    }

    this.normalizeSchema(schema);
    return schema;
  }
}

export default SchemaParser;
