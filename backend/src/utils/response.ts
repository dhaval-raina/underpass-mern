import { Response } from 'express';

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export function sendSuccess<T>(res: Response, data: T, message?: string, status = 200): void {
  res.status(status).json({
    success: true,
    ...(message && { message }),
    data,
  });
}

export function sendCreated<T>(res: Response, data: T, message?: string): void {
  sendSuccess(res, data, message || 'Created successfully', 201);
}

export function sendPaginated<T>(res: Response, data: T[], pagination: Pagination): void {
  res.status(200).json({
    success: true,
    data,
    pagination,
  });
}

export function sendMessage(res: Response, message: string, status = 200): void {
  res.status(status).json({
    success: true,
    message,
  });
}