export interface SchemaVersion {
  version: string;
  locale?: string;
  outputFormat?: OutputFormat;
  fileOutput?: string;
  count?: number;
  tables: Table[];
  plugins?: PluginConfig[];
  hooks?: HookConfig[];
}

export interface Table {
  name: string;
  fields: Field[];
  relationships?: Relationship[];
  rowCount?: number;
}

export interface Field {
  name: string;
  type: FieldType;
  constraints?: FieldConstraints;
  generator?: GeneratorConfig;
  domain?: string;
  example?: string;
}

export interface FieldConstraints {
  min?: number | string | Date;
  max?: number | string | Date;
  enum?: (string | number)[];
  regex?: string;
  required?: boolean;
  unique?: boolean;
  default?: unknown;
}

export interface GeneratorConfig {
  name: string;
  params?: Record<string, unknown>;
}

export interface Relationship {
  type: RelationshipType;
  targetTable: string;
  foreignKey: string;
  sourceKey?: string;
}

export type RelationshipType = 'hasMany' | 'belongsTo' | 'hasOne';

export type FieldType =
  | 'string'
  | 'text'
  | 'firstname'
  | 'lastname'
  | 'fullname'
  | 'email'
  | 'phone'
  | 'uuid'
  | 'integer'
  | 'float'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'timestamp'
  | 'between'
  | 'address'
  | 'city'
  | 'state'
  | 'country'
  | 'zipcode'
  | 'company'
  | 'url'
  | 'color'
  | 'hexColor'
  | 'domain'
  | 'ip'
  | 'ipv4'
  | 'ipv6'
  | 'useragent'
  | 'creditcard'
  | 'currency'
  | 'money'
  | 'paragraph'
  | 'sentence'
  | 'word'
  | 'words'
  | 'ssn'
  | 'avatar'
  | 'gender'
  | 'age'
  | 'genderize'
  | 'hammertime'
  | 'university'
  | 'latitude'
  | 'longitude'
  | '自制'
  | 'custom';

export type OutputFormat = 'csv' | 'json' | 'sql' | 'sequelize' | 'prisma';

export interface PluginConfig {
  name: string;
  path?: string;
  enabled?: boolean;
}

export interface HookConfig {
  beforeGenerate?: string;
  afterGenerate?: string;
}

export interface GeneratedRow {
  [key: string]: unknown;
}

export interface GeneratedData {
  tableName: string;
  rows: GeneratedRow[];
}

export interface GenerationProgress {
  currentTable: string;
  currentRow: number;
  totalRows: number;
  percentage: number;
}

export interface GenerationOptions {
  count?: number;
  format?: OutputFormat;
  outputPath?: string;
  locale?: string;
  verbose?: boolean;
  dryRun?: boolean;
  onProgress?: (progress: GenerationProgress) => void;
}

export interface SeedOptions extends GenerationOptions {
  connectionString?: string;
  orm?: 'sequelize' | 'prisma';
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  path: string;
  message: string;
  code: string;
}

export interface ValidationWarning {
  path: string;
  message: string;
  code: string;
}

export interface PluginAPI {
  registerGenerator: (name: string, generator: CustomGenerator) => void;
  registerValidator: (name: string, validator: CustomValidator) => void;
  registerOutputAdapter: (name: string, adapter: OutputAdapter) => void;
  getGenerators: () => Record<string, CustomGenerator>;
  log: (message: string, level?: 'info' | 'warn' | 'error') => void;
}

export interface CustomGenerator {
  name: string;
  generate: (params?: Record<string, unknown>) => unknown;
}

export interface CustomValidator {
  name: string;
  validate: (value: unknown, constraints?: FieldConstraints) => boolean;
}

export interface OutputAdapter {
  name: string;
  write: (data: GeneratedRow[], options?: Record<string, unknown>) => Promise<void>;
  writeStream?: (stream: NodeJS.WritableStream, data: GeneratedRow[], options?: Record<string, unknown>) => Promise<void>;
}

export interface AugmenterConfig {
  enabled: boolean;
  provider?: 'openai' | 'local';
  apiKey?: string;
  baseURL?: string;
  model?: string;
  promptTemplate?: string;
}

export interface ForeignKeyMap {
  [tableName: string]: {
    [fieldName: string]: unknown[];
  };
}
