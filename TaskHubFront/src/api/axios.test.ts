import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { apiClient, TOKEN_STORAGE_KEY } from './axios';

describe('axios apiClient interceptors', () => {
  const originalAdapter = apiClient.defaults.adapter;

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it('dodaje nagłówek Authorization Bearer, gdy token istnieje w localStorage', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'moj-tajny-jwt');

    let capturedHeaders: InternalAxiosRequestConfig['headers'] | undefined;

    apiClient.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      capturedHeaders = config.headers;
      return {
        data: { ok: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    });

    await apiClient.get('/tasks');

    const headersRecord = capturedHeaders as Record<string, unknown> | undefined; 
    const authHeader =
      capturedHeaders instanceof AxiosHeaders
        ? capturedHeaders.get('Authorization')
        : headersRecord?.Authorization; 

    expect(authHeader).toBe('Bearer moj-tajny-jwt');
  });

  it('nie dodaje nagłówka Authorization, gdy brak tokenu w localStorage', async () => {
    let capturedHeaders: InternalAxiosRequestConfig['headers'] | undefined;

    apiClient.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      capturedHeaders = config.headers;
      return {
        data: [],
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    });

    await apiClient.get('/tasks');

    const headersRecord = capturedHeaders as Record<string, unknown> | undefined; 
    const authHeader =
      capturedHeaders instanceof AxiosHeaders
        ? capturedHeaders.get('Authorization')
        : headersRecord?.Authorization;

    expect(authHeader).toBeUndefined();
  });

  it('przy 401 usuwa token z localStorage i przekierowuje na /login', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'wygasly-token');

    const locationMock = { pathname: '/tasks', href: 'http://localhost:5173/tasks' };
    vi.stubGlobal('location', locationMock);

    apiClient.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      const error = new Error('Unauthorized') as Error & {
        config: InternalAxiosRequestConfig;
        response: AxiosResponse;
        isAxiosError: boolean;
      };
      error.config = config;
      error.isAxiosError = true;
      error.response = {
        data: { message: 'Token expired' },
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      };
      throw error;
    });

    await expect(apiClient.get('/users')).rejects.toThrow('Unauthorized');

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(locationMock.href).toBe('/login');
  });

  it('przy 403 nie usuwa tokenu ani nie przekierowuje na /login', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'wazny-token-pracownika');

    const locationMock = { pathname: '/profile', href: 'http://localhost:5173/profile' };
    vi.stubGlobal('location', locationMock);

    apiClient.defaults.adapter = vi.fn(async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
      const error = new Error('Forbidden') as Error & {
        config: InternalAxiosRequestConfig;
        response: AxiosResponse;
        isAxiosError: boolean;
      };
      error.config = config;
      error.isAxiosError = true;
      error.response = {
        data: { message: 'Access denied' },
        status: 403,
        statusText: 'Forbidden',
        headers: {},
        config,
      };
      throw error;
    });

    await expect(apiClient.get('/users')).rejects.toThrow('Forbidden');

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('wazny-token-pracownika');
    expect(locationMock.href).toBe('http://localhost:5173/profile');
  });
});