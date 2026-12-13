import { Response } from 'express';

/**
 * Sends a standardized successful JSON response.
 */
export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  data: T,
  message?: string,
): void {
  res.status(statusCode).json({
    success: true,
    ...(message ? { message } : {}),
    data,
  });
}
