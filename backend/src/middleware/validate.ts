import { Request, Response, NextFunction } from 'express';
import { AnyZodObject } from 'zod';

/**
 * Generic middleware factory that validates req.body against a Zod schema.
 * Throws a ZodError (caught by the central error handler) on failure,
 * and replaces req.body with the parsed & type-coerced result on success.
 */
export const validateBody =
  (schema: AnyZodObject) =>
  (req: Request, res: Response, next: NextFunction): void => {
    req.body = schema.parse(req.body);
    next();
  };
