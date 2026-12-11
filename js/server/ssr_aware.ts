import {JsonValue} from '@bufbuild/protobuf';

import { checkExists } from '../common/asserts';
import { Future, asFuture } from '../common/futures';
import { fetchGlobalDeps } from '../corgi/deps';
import { HistoryService } from '../corgi/history/history_service';

export interface DataKey {
  method: string;
  request: JsonValue;
}

export interface DataResult<V> {
  kind: 'result';
  value: V;
}

export interface DataHttpError {
  kind: 'http_error';
  code: number;
  message?: string;
}

export type ServerResponse = DataResult<JsonValue> | DataHttpError;

declare global {
  interface Window {
    INITIAL_DATA?: Array<[key: DataKey, value: ServerResponse]>;
    SERVER_SIDE_RENDER?: {
      cookies(): string;
      currentUrl(): string;
      requestDataBatch(keys: DataKey[]): Future<ServerResponse[]>;
      language(): string;
      redirectTo(url: string): void;
      setCanonicalPath(path: string): void;
      setDescription(description: string): void;
      setIndexable(indexable: boolean): void;
      setStatusCode(statusCode: number): void;
      setTitle(title: string): void;
    };
  }
}

export function currentUrl(): URL {
  let url;
  if (process.env.CORGI_FOR_BROWSER) {
    url = window.location.href;
  } else {
    url = checkExists(window.SERVER_SIDE_RENDER).currentUrl();
  }
  return new URL(url);
}

function httpError(code: number, message: string): DataHttpError {
  return {kind: 'http_error', code, message};
}

export function requestDataBatch(keys: DataKey[]): Future<ServerResponse[]> {
  if (process.env.CORGI_FOR_BROWSER) {
    const p = fetch('/api/data', {
      method: 'POST',
      body: JSON.stringify({keys}),
      headers: {'Content-Type': 'application/json'},
    })
        .then(response => {
          // A proxy's error page has no answer for each key, so every key gets its status.
          if (!response.ok) {
            return keys.map(() => httpError(response.status, response.statusText));
          }
          // The server answered, so a body that isn't JSON is its error and not the network's.
          return response.json().then(
              body => body.values,
              (e: unknown) => keys.map(() => httpError(response.status, `Malformed response: ${e}`)));
        });
    return asFuture(p);
  } else {
    return checkExists(window.SERVER_SIDE_RENDER).requestDataBatch(keys);
  }
}

export function initialData(): Array<[key: DataKey, value: ServerResponse]> {
  return window.INITIAL_DATA ?? [];
}

export function getLanguage(): string {
  let language;
  if (process.env.CORGI_FOR_BROWSER) {
    language = window.navigator?.language;
  } else {
    language = checkExists(window.SERVER_SIDE_RENDER).language();
  }
  return language ?? 'unknown';
}

export function redirectTo(url: string): void {
  if (process.env.CORGI_FOR_BROWSER) {
    fetchGlobalDeps({
      services: {history: HistoryService},
    }).then(deps => {
      deps.services.history.replaceTo(url);
    });
  } else {
    checkExists(window.SERVER_SIDE_RENDER).redirectTo(url);
  }
}

export function setCanonicalPath(path: string): void {
  if (process.env.CORGI_FOR_BROWSER) {
    headElement('link', 'rel', 'canonical')
        .setAttribute('href', new URL(path, window.location.origin).href);
  } else {
    checkExists(window.SERVER_SIDE_RENDER).setCanonicalPath(path);
  }
}

export function setDescription(description: string): void {
  if (process.env.CORGI_FOR_BROWSER) {
    headElement('meta', 'name', 'description').setAttribute('content', description);
  } else {
    checkExists(window.SERVER_SIDE_RENDER).setDescription(description);
  }
}

export function setIndexable(indexable: boolean): void {
  if (process.env.CORGI_FOR_BROWSER) {
    headElement('meta', 'name', 'robots').setAttribute('content', indexable ? 'all' : 'noindex');
  } else {
    checkExists(window.SERVER_SIDE_RENDER).setIndexable(indexable);
  }
}

export function setStatusCode(statusCode: number): void {
  if (!process.env.CORGI_FOR_BROWSER) {
    checkExists(window.SERVER_SIDE_RENDER).setStatusCode(statusCode);
  }
}

export function setTitle(title: string): void {
  if (process.env.CORGI_FOR_BROWSER) {
    document.title = title;
  } else {
    checkExists(window.SERVER_SIDE_RENDER).setTitle(title);
  }
}


// Finds the element in <head> with the attribute, or adds one if the page didn't render it.
function headElement(tag: string, key: string, value: string): Element {
  const existing = document.head.querySelector(`${tag}[${key}="${value}"]`);
  if (existing) {
    return existing;
  }
  const element = document.createElement(tag);
  element.setAttribute(key, value);
  document.head.append(element);
  return element;
}
