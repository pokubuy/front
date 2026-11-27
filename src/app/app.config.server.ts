import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { HttpBackend } from '@angular/common/http';
import { ApiServerBackendService } from './services/api-server-backend.service';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: HttpBackend, useClass: ApiServerBackendService },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
