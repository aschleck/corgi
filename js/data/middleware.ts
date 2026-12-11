import {Message} from '@bufbuild/protobuf';

import {Future, resolvedFuture} from '../common/futures';
import {DataHttpError, DataResult} from '../server/ssr_aware';

import {getCache, putCache} from './caching';

// The requestor answers with these when the server never did, so a ServerResponse is never one.
interface DataNetworkError {
  kind: 'network_error';
  // What the request rejected with, such as fetch's TypeError.
  cause: unknown;
}

interface DataTimeoutError {
  kind: 'timeout_error';
  timeoutMs: number;
}

export type DataFailure = DataHttpError | DataNetworkError | DataTimeoutError;

export type Response<V> = DataResult<V> | DataFailure;

export interface Middleware {
  onRequest?(method: string, request: Message):
    | {
      action: 'continue';
      request: Message;
    }
    | {
      action: 'return';
      response: Response<Message>;
    };

  onResponse?(method: string, request: Message, response: Response<Message>):
    Future<Response<Message>>;
}

export class CachingMiddleware implements Middleware {

  onRequest(method: string, request: Message) {
    const cached = getCache(method, request);
    if (cached) {
      return {
        action: 'return',
        response: {
          kind: 'result',
          value: cached,
        },
      } as const;
    } else {
      return {action: 'continue', request} as const;
    }
  }

  onResponse(method: string, request: Message, response: Response<Message>) {
    if (response.kind === 'result') {
      putCache(method, request, response.value);
    }
    return resolvedFuture(response);
  }
}
