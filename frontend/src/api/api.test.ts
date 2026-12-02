import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { authApi } from './authApi';
import { apiClient, getErrorMessage, SESSION_EXPIRED_EVENT, tokenStorage } from './client';
import { notesApi } from './notesApi';

const axiosError = (status?: number, data?: unknown, url = '/notes'): AxiosError => {
  const config = { url, headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  const response = status
    ? ({ status, data, statusText: '', headers: {}, config } as AxiosResponse)
    : undefined;
  return new AxiosError('Request failed', 'ERR', config, undefined, response);
};

describe('getErrorMessage', () => {
  it('joins field-level validation details', () => {
    const err = axiosError(400, { message: 'Validation failed', details: [{ message: 'A' }, { message: 'B' }] });
    expect(getErrorMessage(err)).toBe('A. B');
  });

  it('uses the API message', () => {
    expect(getErrorMessage(axiosError(409, { message: 'Email taken' }))).toBe('Email taken');
  });

  it('explains network failures', () => {
    expect(getErrorMessage(axiosError())).toMatch(/Cannot reach the server/);
  });

  it('falls back for unknown values', () => {
    expect(getErrorMessage(new Error('plain'))).toBe('plain');
    expect(getErrorMessage(42, 'fallback')).toBe('fallback');
  });
});

describe('apiClient interceptors', () => {
  type Handler<T> = { fulfilled: (v: T) => T; rejected: (e: unknown) => Promise<unknown> };
  const requestHandler = (apiClient.interceptors.request as unknown as { handlers: Handler<InternalAxiosRequestConfig>[] })
    .handlers[0];
  const responseHandler = (apiClient.interceptors.response as unknown as { handlers: Handler<AxiosResponse>[] })
    .handlers[0];

  beforeEach(() => localStorage.clear());

  it('adds the bearer token when present', () => {
    tokenStorage.set('abc');
    const config = requestHandler.fulfilled({ headers: new AxiosHeaders() } as InternalAxiosRequestConfig);
    expect(config.headers.Authorization).toBe('Bearer abc');
  });

  it('clears the session on a 401 from a protected endpoint', async () => {
    tokenStorage.set('abc');
    const listener = jest.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, listener);

    await expect(responseHandler.rejected(axiosError(401, {}, '/notes'))).rejects.toBeInstanceOf(AxiosError);

    expect(tokenStorage.get()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
  });

  it('does not clear the session for a failed login', async () => {
    tokenStorage.set('abc');
    await expect(responseHandler.rejected(axiosError(401, {}, '/auth/login'))).rejects.toBeDefined();
    expect(tokenStorage.get()).toBe('abc');
  });
});

describe('API modules', () => {
  afterEach(() => jest.restoreAllMocks());

  it('notesApi.list maps filters to query params', async () => {
    const get = jest.spyOn(apiClient, 'get').mockResolvedValue({ data: { data: { notes: [], pagination: {} } } });

    await notesApi.list({ search: 'milk', pinned: 'unpinned', sortBy: 'title', order: 'asc', page: 2, limit: 10 });

    expect(get).toHaveBeenCalledWith('/notes', {
      params: { search: 'milk', pinned: 'false', sortBy: 'title', order: 'asc', page: 2, limit: 10 },
    });
  });

  it('notesApi.list omits the "all" pinned filter', async () => {
    const get = jest.spyOn(apiClient, 'get').mockResolvedValue({ data: { data: {} } });
    await notesApi.list({ pinned: 'all' });
    expect(get).toHaveBeenCalledWith('/notes', { params: {} });
  });

  it('notesApi CRUD + import/export call the right endpoints', async () => {
    const note = { id: 1 };
    jest.spyOn(apiClient, 'get').mockResolvedValue({ data: { data: note, version: 1 } });
    const post = jest.spyOn(apiClient, 'post').mockResolvedValue({ data: { data: { ...note, imported: 2 } } });
    const put = jest.spyOn(apiClient, 'put').mockResolvedValue({ data: { data: note } });
    const del = jest.spyOn(apiClient, 'delete').mockResolvedValue({});

    expect(await notesApi.get(1)).toEqual(note);
    await notesApi.create({ title: 'a', content: '', pinned: false });
    await notesApi.update(1, { pinned: true });
    await notesApi.remove(1);
    expect(await notesApi.importMany([])).toBe(2);
    expect((await notesApi.exportAll()).version).toBe(1);

    expect(post).toHaveBeenCalledWith('/notes', { title: 'a', content: '', pinned: false });
    expect(put).toHaveBeenCalledWith('/notes/1', { pinned: true });
    expect(del).toHaveBeenCalledWith('/notes/1');
  });

  it('authApi calls the auth endpoints', async () => {
    const result = { token: 't', user: { id: 1 } };
    const post = jest.spyOn(apiClient, 'post').mockResolvedValue({ data: { data: result } });
    jest.spyOn(apiClient, 'get').mockResolvedValue({ data: { data: result.user } });
    const put = jest.spyOn(apiClient, 'put').mockResolvedValue({ data: { data: result.user } });

    expect(await authApi.login({ email: 'a', password: 'b' })).toEqual(result);
    expect(await authApi.signup({ name: 'n', email: 'a', password: 'b' })).toEqual(result);
    await authApi.logout();
    expect(await authApi.me()).toEqual(result.user);
    await authApi.updateProfile('New');

    expect(post).toHaveBeenCalledWith('/auth/logout');
    expect(put).toHaveBeenCalledWith('/auth/me', { name: 'New' });
  });
});
