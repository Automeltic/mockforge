import { FieldConstraints, GeneratedRow } from '../../types/schema';

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  field: string;
  value: unknown;
  message: string;
}

export class FieldValidator {
  validate(value: unknown, constraints: FieldConstraints, fieldName: string): ValidationResult {
    const errors: ValidationError[] = [];

    if (constraints.required && (value === null || value === undefined || value === '')) {
      errors.push({
        field: fieldName,
        value,
        message: `Field "${fieldName}" is required but got empty value`,
      });
    }

    if (value === null || value === undefined) {
      return { valid: errors.length === 0, errors };
    }

    if (typeof value === 'number') {
      if (constraints.min !== undefined && value < (constraints.min as number)) {
        errors.push({
          field: fieldName,
          value,
          message: `Field "${fieldName}" value ${value} is less than minimum ${constraints.min}`,
        });
      }

      if (constraints.max !== undefined && value > (constraints.max as number)) {
        errors.push({
          field: fieldName,
          value,
          message: `Field "${fieldName}" value ${value} is greater than maximum ${constraints.max}`,
        });
      }
    }

    if (typeof value === 'string') {
      if (constraints.min !== undefined && value.length < (constraints.min as number)) {
        errors.push({
          field: fieldName,
          value,
          message: `Field "${fieldName}" length ${value.length} is less than minimum ${constraints.min}`,
        });
      }

      if (constraints.max !== undefined && value.length > (constraints.max as number)) {
        errors.push({
          field: fieldName,
          value,
          message: `Field "${fieldName}" length ${value.length} is greater than maximum ${constraints.max}`,
        });
      }

      if (constraints.regex) {
        try {
          const regex = new RegExp(constraints.regex);
          if (!regex.test(value)) {
            errors.push({
              field: fieldName,
              value,
              message: `Field "${fieldName}" value does not match regex pattern: ${constraints.regex}`,
            });
          }
        } catch {
          errors.push({
            field: fieldName,
            value,
            message: `Invalid regex pattern: ${constraints.regex}`,
          });
        }
      }
    }

    if (constraints.enum && Array.isArray(constraints.enum)) {
      if (!constraints.enum.includes(value as string | number)) {
        errors.push({
          field: fieldName,
          value,
          message: `Field "${fieldName}" value "${value}" is not in allowed enum values: ${constraints.enum.join(', ')}`,
        });
      }
    }

    return { valid: errors.length === 0, errors };
  }

  validateRow(row: GeneratedRow, fields: { name: string; constraints?: FieldConstraints }[]): ValidationResult {
    const allErrors: ValidationError[] = [];

    for (const field of fields) {
      const value = row[field.name];
      if (field.constraints) {
        const result = this.validate(value, field.constraints, field.name);
        if (!result.valid) {
          allErrors.push(...result.errors);
        }
      }
    }

    return { valid: allErrors.length === 0, errors: allErrors };
  }
}

export default FieldValidator;
