import { FieldValidator } from '../../src/core/validators/field-validator';

describe('FieldValidator', () => {
  let validator: FieldValidator;

  beforeEach(() => {
    validator = new FieldValidator();
  });

  describe('validate', () => {
    it('should validate required fields', () => {
      const result1 = validator.validate(null, { required: true }, 'field1');
      expect(result1.valid).toBe(false);
      expect(result1.errors[0].message).toContain('required');

      const result2 = validator.validate('value', { required: true }, 'field1');
      expect(result2.valid).toBe(true);
    });

    it('should validate min/max for numbers', () => {
      const result1 = validator.validate(5, { min: 10 }, 'num');
      expect(result1.valid).toBe(false);
      expect(result1.errors[0].message).toContain('less than minimum');

      const result2 = validator.validate(15, { min: 10 }, 'num');
      expect(result2.valid).toBe(true);

      const result3 = validator.validate(15, { max: 10 }, 'num');
      expect(result3.valid).toBe(false);
      expect(result3.errors[0].message).toContain('greater than maximum');

      const result4 = validator.validate(5, { max: 10 }, 'num');
      expect(result4.valid).toBe(true);
    });

    it('should validate string length constraints', () => {
      const result1 = validator.validate('ab', { min: 5 } as any, 'str');
      expect(result1.valid).toBe(false);

      const result2 = validator.validate('abcdef', { min: 5 } as any, 'str');
      expect(result2.valid).toBe(true);

      const result3 = validator.validate('abcdefgh', { max: 5 } as any, 'str');
      expect(result3.valid).toBe(false);

      const result4 = validator.validate('abc', { max: 5 } as any, 'str');
      expect(result4.valid).toBe(true);
    });

    it('should validate enum values', () => {
      const result1 = validator.validate('red', { enum: ['red', 'blue', 'green'] }, 'color');
      expect(result1.valid).toBe(true);

      const result2 = validator.validate('yellow', { enum: ['red', 'blue', 'green'] }, 'color');
      expect(result2.valid).toBe(false);
      expect(result2.errors[0].message).toContain('not in allowed enum');
    });

    it('should validate regex patterns', () => {
      const result1 = validator.validate('ABC123', { regex: '^[A-Z]{3}\\d{3}$' }, 'code');
      expect(result1.valid).toBe(true);

      const result2 = validator.validate('abc123', { regex: '^[A-Z]{3}\\d{3}$' }, 'code');
      expect(result2.valid).toBe(false);
      expect(result2.errors[0].message).toContain('does not match regex');
    });

    it('should handle invalid regex gracefully', () => {
      const result = validator.validate('test', { regex: '[invalid(' }, 'code');
      expect(result.valid).toBe(false);
      expect(result.errors[0].message).toContain('Invalid regex');
    });
  });

  describe('validateRow', () => {
    it('should validate all fields in a row', () => {
      const row = { name: 'John', age: 15 };
      const fields = [
        { name: 'name', constraints: { required: true } },
        { name: 'age', constraints: { min: 18 } },
      ];

      const result = validator.validateRow(row, fields);
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].field).toBe('age');
    });

    it('should pass validation for valid row', () => {
      const row = { name: 'John', age: 25 };
      const fields = [
        { name: 'name', constraints: { required: true } },
        { name: 'age', constraints: { min: 18, max: 99 } },
      ];

      const result = validator.validateRow(row, fields);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });
});
