import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AUTH_SERVICE } from '../core/domain/ports/auth-service.interface';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AUTH_SERVICE);
  const token = authService.getToken();

  // Si disponemos de un token activo, lo adjuntamos a la cabecera de la petición
  if (token) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: token
      }
    });
    return next(authReq);
  }

  return next(req);
};