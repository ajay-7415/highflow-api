import { HttpClient } from '../http';
import { readRefreshTokens } from '../auth-refresh';
import {
  AuthResponse,
  LoginRequest,
  RefreshTokenRequest,
  RefreshTokenResponse,
  RegisterRequest,
  User,
  RequestOptions,
} from '../types';

export class AuthResource {
  constructor(private http: HttpClient) {}

  /**
   * Register a new HighFlow user account.
   */
  async register(params: RegisterRequest, options?: RequestOptions): Promise<AuthResponse> {
    const res = await this.http.post<AuthResponse>('/auth/register', params, {
      ...options,
      skipAuth: true,
    });
    if (res?.tokens?.accessToken) {
      this.http.setToken(res.tokens.accessToken, res.tokens.refreshToken);
    }
    return res;
  }

  /**
   * Authenticate with email & password and obtain JWT tokens.
   */
  async login(params: LoginRequest, options?: RequestOptions): Promise<AuthResponse> {
    const res = await this.http.post<AuthResponse>('/auth/login', params, {
      ...options,
      skipAuth: true,
    });
    if (res?.tokens?.accessToken) {
      this.http.setToken(res.tokens.accessToken, res.tokens.refreshToken);
    }
    return res;
  }

  /**
   * Refresh current access token using a refresh token.
   */
  async refreshToken(
    refreshToken?: string,
    options?: RequestOptions,
  ): Promise<RefreshTokenResponse> {
    const token = refreshToken || this.http.getTokens().refreshToken;
    if (!token) {
      throw new Error('No refresh token provided or stored in client');
    }
    const payload: RefreshTokenRequest = { refreshToken: token };
    const res = await this.http.post<unknown>('/auth/refresh', payload, {
      ...options,
      skipAuth: true,
    });
    const tokens = readRefreshTokens(res);
    if (!tokens) {
      throw new Error('Invalid token refresh response');
    }
    this.http.setToken(tokens.accessToken, tokens.refreshToken);
    return tokens;
  }

  /**
   * Retrieve the currently authenticated user's profile.
   */
  async me(options?: RequestOptions): Promise<User> {
    return this.http.get<User>('/auth/me', options);
  }
}
