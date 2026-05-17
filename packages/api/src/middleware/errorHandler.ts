import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: 'Données invalides',
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof Error) {
    console.error('[API Error]', err.message);
    res.status(500).json({ success: false, error: err.message });
    return;
  }

  res.status(500).json({ success: false, error: 'Erreur interne du serveur' });
}
