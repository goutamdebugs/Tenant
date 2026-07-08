import { Request, Response, NextFunction } from "express";
import { UserFriendlyException } from "../dtos/common/UserFriendlyException";
import { LocalizedException } from "../dtos/common/LocalizedException"; // new helper (see below)

/**
 * Express error‑handling middleware.
 * Translates the error message if a translation function exists on the request,
 * then sends a standardised JSON error response.
 */
export const GlobalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (res.headersSent) {
        return _next(err);
    }
  // Determine status code
  const statusCode = err.statusCode || err.status || 500;

  // Build the translation key and parameters
  let translationKey = err.message || "error.internalServerError";
  let translationParams: Record<string, any> | undefined;

  // If the error is a LocalizedException, use its key and params
  if (err instanceof LocalizedException) {
    translationKey = err.message; // key
    translationParams = err.params;
  }
  // Handle Sequelize errors
  else if (err.name === "SequelizeUniqueConstraintError") {
    translationKey = "error.uniqueViolation";
  } else if (err.name === "SequelizeValidationError") {
    translationKey = "error.validationError";
    translationParams = { errors: err.errors?.map((e: any) => e.message).join(", ") };
  }

  // Translate the message if i18n is configured
  const translatedMessage =
    typeof req.t === "function"
      ? req.t(translationKey, translationParams)
      : translationKey;

  // Standardised JSON response – see requirements
  res.status(statusCode).json({
    success: false,
    message: translatedMessage,
    statusCode,
    data: null,
  });
};