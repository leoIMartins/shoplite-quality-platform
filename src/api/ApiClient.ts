import type { APIRequestContext, APIResponse } from '@playwright/test';

/**
 * Thin base for domain API clients.
 *
 * Methods return the raw APIResponse on purpose: tests decide what to assert
 * (status, headers, body), and negative tests stay as easy to write as happy paths.
 */
export abstract class ApiClient {
  constructor(
    protected readonly request: APIRequestContext,
    protected readonly token?: string,
  ) {}

  private headers(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  protected get(url: string): Promise<APIResponse> {
    return this.request.get(url, { headers: this.headers() });
  }

  protected post(url: string, data?: unknown): Promise<APIResponse> {
    return this.request.post(url, { headers: this.headers(), data });
  }

  protected delete(url: string): Promise<APIResponse> {
    return this.request.delete(url, { headers: this.headers() });
  }
}
