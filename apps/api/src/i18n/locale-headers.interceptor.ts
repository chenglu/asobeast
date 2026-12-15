import { SOURCE_LOCALE, WEB_CHINESE, type Locale } from '@asobeast/shared';
import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { type Observable, tap, map } from 'rxjs';
import { localizeReport, wantsChinese } from './response-copy';
import type { AuthenticatedRequest } from '../auth/auth.types';
import { requestLocale, varyByLocale } from './request-locale';

function nameLanguage(response: Response, locale: Locale): void {
  if (response.headersSent) return;
  response.setHeader('Content-Language', locale);
  if (!response.hasHeader('Cache-Control')) {
    response.setHeader('Cache-Control', 'private');
  }
}

@Injectable()
export class LocaleHeadersInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request & AuthenticatedRequest>();
    const response = http.getResponse<Response>();
    varyByLocale(request, response);
    if (
      request.credential === 'session' &&
      wantsChinese(request) &&
      /^\/(?:apps\/[^/]+\/)?(?:audit|actions|alerts)(?:\/|$)/.test(request.path)
    ) {
      return next.handle().pipe(
        map((report) => {
          nameLanguage(response, WEB_CHINESE);
          return localizeReport(report);
        }),
      );
    }
    const locale = requestLocale(request);
    if (locale === SOURCE_LOCALE) return next.handle();
    return next.handle().pipe(tap(() => nameLanguage(response, locale)));
  }
}
