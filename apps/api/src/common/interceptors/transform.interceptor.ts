import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiEnvelope<T> {
  data: T;
}

/** Wraps successful responses in { data }. Skips already-enveloped/raw responses. */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiEnvelope<T> | T> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiEnvelope<T> | T> {
    return next.handle().pipe(
      map((data) => {
        // leave streamed files / raw binary / undefined bodies untouched — wrapping
        // a StreamableFile or Buffer in { data } would serialize it to JSON garbage.
        if (data === undefined || data === null) return data;
        if (data instanceof StreamableFile || Buffer.isBuffer(data)) return data;
        if (typeof data === 'object' && data !== null && 'data' in (data as object)) {
          return data;
        }
        return { data };
      }),
    );
  }
}
