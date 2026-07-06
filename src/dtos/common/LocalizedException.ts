import { UserFriendlyException } from "./UserFriendlyException";

/**
 * Custom exception that supports i18n interpolation.
 * Used in place of UserFriendlyException when the error message
 * contains dynamic values (e.g. user ID, email).
 */
export class LocalizedException extends UserFriendlyException {
  public readonly params?: Record<string, any>;

  constructor(key: string, statusCode: number, params?: Record<string, any>) {
    super(key, statusCode);
    this.params = params;
  }
}