import { Response } from 'express';

/** Pagination metadata returned in paginated responses. */
interface Pagination {
  /** Current page number (1-indexed). */
  page: number;
  /** Number of items per page. */
  limit: number;
  /** Total number of items across all pages. */
  total: number;
  /** Total number of pages. */
  pages: number;
}

/**
 * Send a success JSON response with optional message and custom status code.
 *
 * @param res - Express response object.
 * @param data - Payload to include in the response body.
 * @param message - Optional success message.
 * @param status - HTTP status code (default: 200).
 */
export function sendSuccess<T>(res: Response, data: T, message?: string, status = 200): void {
  res.status(status).json({
    success: true,
    ...(message && { message }),
    data,
  });
}

/**
 * Send a 201 Created response with data and optional message.
 *
 * @param res - Express response object.
 * @param data - Payload for the created resource.
 * @param message - Optional success message (default: 'Created successfully').
 */
export function sendCreated<T>(res: Response, data: T, message?: string): void {
  sendSuccess(res, data, message || 'Created successfully', 201);
}

/**
 * Send a paginated list response with page metadata.
 *
 * @param res - Express response object.
 * @param data - Array of items for the current page.
 * @param pagination - Pagination metadata (page, limit, total, pages).
 */
export function sendPaginated<T>(res: Response, data: T[], pagination: Pagination): void {
  res.status(200).json({
    success: true,
    data,
    pagination,
  });
}

/**
 * Send a simple message-only JSON response.
 *
 * @param res - Express response object.
 * @param message - Response message string.
 * @param status - HTTP status code (default: 200).
 */
export function sendMessage(res: Response, message: string, status = 200): void {
  res.status(status).json({
    success: true,
    message,
  });
}