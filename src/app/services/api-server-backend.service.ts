import { inject, Injectable, REQUEST } from '@angular/core';
import { FetchBackend, HttpEvent, HttpRequest } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// Registered only on the server, after HTTP interceptors and the hydration cache.
@Injectable()
export class ApiServerBackendService extends FetchBackend {
  private readonly origin = new URL(inject(REQUEST)?.url ?? environment.domain).origin;

  override handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const url = new URL(request.url, this.origin);
    const prefix = environment.apiDomain.replace(/\/$/, '');
    if (url.origin !== this.origin || !url.pathname.startsWith(`${prefix}/`)) {
      return super.handle(request);
    }
    const target = environment.apiProxyTarget.replace(/\/$/, '');
    return super.handle(
      request.clone({
        url: target + url.pathname.slice(prefix.length) + url.search,
      }),
    );
  }
}
