# MockForge

**MockForge** is a powerful Node.js CLI tool that enables developers to generate realistic, domain-specific test data with minimal effort. By defining schemas in simple JSON or YAML files, you can produce data in CSV, JSON, or SQL formats, or directly inject into popular ORMs like Sequelize and Prisma.

## Features

- **Simple Schema Definition**: Define your data model in JSON or YAML with minimal configuration
- **Realistic Data Generation**: Uses Chance.js and Faker.js for plausible, realistic data
- **Multiple Output Formats**: Generate CSV, JSON, SQL insert statements
- **Direct Database Seeding**: Seed directly into Sequelize or Prisma ORM models
- **Foreign Key Support**: Maintain referential integrity across related tables
- **Plugin System**: Extend functionality with custom generators and validators
- **AI-Powered Augmentation**: Optional OpenAI integration for more realistic data (coming soon)
- **Interactive Mode**: Step-by-step schema creation wizard
- **CI/CD Integration**: Works seamlessly with GitHub Actions and other CI/CD pipelines
- **Streaming Support**: Generate millions of rows efficiently with streaming

## Installation

```bash
npm install -g mockforge
```

Or use with npx:

```bash
npx mockforge generate schema.yaml
```

## Quick Start

### 1. Create a Schema File

Create a `mockforge.yaml` file:

```yaml
version: "1.0"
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
```

### 2. Generate Data

```bash
mockforge generate schema.yaml -o users.json -f json
```

### 3. Seed a Database

```bash
mockforge seed schema.yaml -c "postgresql://user:pass@localhost:5432/mydb" -o sequelize
```

## CLI Commands

### generate

Generate test data from a schema file.

```bash
mockforge generate <schema> [options]

Options:
  -o, --output <path>   Output file path
  -f, --format <format> Output format (csv, json, sql) [default: json]
  -c, --count <number>  Number of rows to generate [default: 100]
  -l, --locale <locale> Locale for data generation [default: en-US]
  -v, --verbose         Enable verbose logging
  -p, --plugins <paths> Comma-separated list of plugin paths
```

### seed

Seed a database directly using an ORM.

```bash
mockforge seed <schema> -c <connection> [options]

Options:
  -c, --connection <string>  Database connection string
  -o, --orm <orm>            ORM to use (sequelize, prisma) [default: sequelize]
  -d, --dry-run              Perform a dry run without inserting data
  -v, --verbose              Enable verbose logging
```

### validate

Validate a schema file without generating data.

```bash
mockforge validate <schema> [options]

Options:
  -v, --verbose  Enable verbose logging
```

### init

Create a starter schema file.

```bash
mockforge init [name] [options]

Options:
  -o, --output <path>  Output file path
  -f, --format <format>  Schema format (yaml, json) [default: yaml]

Templates:
  basic    Basic user schema
  ecommerce  E-commerce with customers, products, orders
  finance  Financial data with accounts and transactions
```

### plugin

Manage plugins.

```bash
mockforge plugin list          List installed plugins
mockforge plugin install <name>  Install a plugin
mockforge plugin remove <name>   Remove a plugin
```

## Supported Field Types

| Type | Description |
|------|-------------|
| `uuid` | UUID v4 |
| `integer` | Random integer |
| `float` | Random floating point number |
| `boolean` | True or false |
| `string` | Random string |
| `text` | Random text |
| `firstname` | First name |
| `lastname` | Last name |
| `fullname` | Full name |
| `email` | Email address |
| `phone` | Phone number |
| `date` | Date (YYYY-MM-DD) |
| `datetime` | DateTime (ISO 8601) |
| `timestamp` | Unix timestamp |
| `address` | Street address |
| `city` | City name |
| `state` | State/Province |
| `country` | Country name |
| `zipcode` | ZIP/Postal code |
| `company` | Company name |
| `url` | URL |
| `paragraph` | Random paragraph |
| `sentence` | Random sentence |
| `word` | Random word |
| `ssn` | Social Security Number |
| `creditcard` | Credit card number |
| `currency` | Currency code |
| `money` | Money amount |
| `gender` | Gender |
| `age` | Age number |
| `avatar` | Avatar URL |
| `color` | Color name |
| `hexColor` | Hex color code |
| `domain` | Domain name |
| `ip` | IP address |
| `ipv4` | IPv4 address |
| `ipv6` | IPv6 address |
| `useragent` | User agent string |
| `uuid` | UUID |
| `custom` | Custom generator |

## Field Constraints

```yaml
fields:
  - name: age
    type: integer
    constraints:
      min: 18
      max: 99
      required: true
  - name: status
    type: string
    constraints:
      enum:
        - active
        - inactive
        - pending
  - name: code
    type: string
    constraints:
      regex: "^[A-Z]{3}\\d{4}$"
```

## Relationships

```yaml
tables:
  - name: users
    fields:
      - name: id
        type: uuid
    relationships:
      - type: hasMany
        targetTable: orders
        foreignKey: user_id

  - name: orders
    fields:
      - name: id
        type: uuid
      - name: user_id
        type: uuid
```

## Programmatic API

```typescript
import { SchemaParser, GeneratorManager, DataPipeline } from 'mockforge';

async function main() {
  const parser = new SchemaParser();
  const schema = await parser.loadSchema('./schema.yaml');

  const generator = new GeneratorManager({ locale: 'en-US' });
  const pipeline = new DataPipeline({ schema, options: {} });

  const data = await pipeline.generateAll();
  console.log(data);
}

main();
```

## Plugin Development

```typescript
// my-generator.ts
export default function(api: MockForgePluginAPI) {
  api.registerGenerator('customssn', {
    name: 'customssn',
    generate: (params) => {
      const area = Math.floor(Math.random() * 900) + 100;
      const group = Math.floor(Math.random() * 90) + 10;
      const serial = Math.floor(Math.random() * 9000) + 1000;
      return `${area}-${group}-${serial}`;
    }
  });
}
```

## Configuration

MockForge can be configured via environment variables:

```bash
# .env
OPENAI_API_KEY=sk-...
AI_ENABLED=false
AI_PROVIDER=openai
LOG_LEVEL=info
```

## Development

```bash
# Clone the repository
git clone https://github.com/mockforge/mockforge.git
cd mockforge

# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Run linting
npm run lint
```

## License

MIT License - see [LICENSE](LICENSE) for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

- [GitHub Issues](https://github.com/mockforge/mockforge/issues)
- [Documentation](https://github.com/mockforge/mockforge#readme)
