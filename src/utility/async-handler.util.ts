import { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Wraps an async Express controller handler so rejected promises are forwarded to next(err).
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
