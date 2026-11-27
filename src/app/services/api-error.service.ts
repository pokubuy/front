import { Service } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

@Service()
export class ApiErrorService {
  message(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse)) return fallback;
    switch (error.status) {
      case 0:
        return 'Сервис недоступен. Попробуйте ещё раз.';
      case 401:
        return 'Войдите в аккаунт ещё раз.';
      case 403:
        return 'Недостаточно прав для этого действия.';
      case 404:
        return 'Запись не найдена. Обновите страницу.';
      case 409:
        return 'Состояние уже изменилось. Обновите список.';
      default:
        return fallback;
    }
  }
}
