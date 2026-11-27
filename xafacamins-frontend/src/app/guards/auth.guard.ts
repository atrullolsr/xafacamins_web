import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AUTH_SERVICE } from '../core/domain/ports/auth-service.interface';

export const authGuard: CanActivateFn = (route) => {
  const authService = inject(AUTH_SERVICE);
  const router = inject(Router);

  // 1. Si no está autenticat, redirigeix al Login
  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  // 2. Si la ruta especifica un rol especific (ex: 'admin')
  const requiredRole = route.data?.['role'] as string | undefined;

  if (requiredRole === 'admin' && !authService.isAdmin()) {
    // Si no es admin, lo redirige al historial general de caminadas
    return router.createUrlTree(['/caminades']);
  }

  // 3. Acceso permes
  return true;
};