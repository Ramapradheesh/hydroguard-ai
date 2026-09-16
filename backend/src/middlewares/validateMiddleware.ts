import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import fs from 'fs';

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      // Security: Clean up uploaded file if validation fails to prevent orphaned file buildup
      if ((req as any).file?.path && fs.existsSync((req as any).file.path)) {
        try {
          fs.unlinkSync((req as any).file.path);
        } catch {
          // Ignore deletion error
        }
      }

      if (error instanceof ZodError) {
        res.status(400).json({
          success: false,
          message: 'Input validation failed',
          errors: error.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        });
        return;
      }
      next(error);
    }
  };
}

