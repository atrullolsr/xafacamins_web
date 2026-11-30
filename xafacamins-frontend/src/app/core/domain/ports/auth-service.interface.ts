import { InjectionToken, Signal } from '@angular/core';
import { User } from '../models/user.model';

export interface Credentials {
  isUsuari?: string | number;
  username: string;
  pass: string;
}

export interface IAuthService {
  currentUser: Signal<User | null>;
  isAuthenticated: Signal<boolean>;
  isAdmin: Signal<boolean>; 
  
  login(credentials: Credentials): Promise<User>;
  logout(): Promise<void>;
  getToken(): string | null;
  
  existeixUsername(username: string, excludeIdUsuari?: string): Promise<boolean>;
  canviarUsername(nouUsername: string, targetId?: string): Promise<void>;
  canviarPassword(novaPassword: string, passwordActual?: string, targetUserId?: string): Promise<void>;
}

export const AUTH_SERVICE = new InjectionToken<IAuthService>('AUTH_SERVICE');