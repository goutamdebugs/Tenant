import { Request, Response, NextFunction } from "express";

/**
 * Wraps an async Express route handler, catching any thrown error
 * and forwarding it to the next error-handling middleware.
 * Eliminates the need for manual try‑catch blocks.
 */
export const AsyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };