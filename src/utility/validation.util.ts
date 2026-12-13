import { z } from 'zod';
import { ValidationException } from '../exception/validation.exception';

/**
 * Parses and validates unknown input using a Zod schema, throwing a ValidationException on failure.
 */
export function parseWithSchema<T>(
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  input: unknown,
): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationException(
      result.error.issues[0]?.message ?? 'Validation failed',
      result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}
