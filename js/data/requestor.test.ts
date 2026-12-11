import {StringValueSchema} from '@bufbuild/protobuf/wkt';

import {Future, asFuture, rejectedFuture, resolvedFuture, unsettledFuture} from '../common/futures';
import {DataKey, ServerResponse} from '../server/ssr_aware';

import {Middleware, Response} from './middleware';
import {DataRequestError, DataRequestor} from './requestor';

// The requestor only reads the schemas, so there's no service to describe.
const BACKENDS = {
  'test.Service': {
    service: undefined,
    methods: {
      echo: [StringValueSchema, StringValueSchema],
    },
  },
} as any;

interface TestRequestor {
  addMiddleware(middleware: Middleware): void;
  requestData(method: string, request: object): Future<unknown>;
}

function newRequestor(getTimeoutMs?: (method: string) => number|undefined): TestRequestor {
  return new DataRequestor(BACKENDS, getTimeoutMs) as any;
}

let sent: DataKey[][];
let answer: () => Future<ServerResponse[]>;
// Timers only fire when a test runs them.
let timeouts: Array<{run: () => void; ms: number; cleared: boolean}>;
const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;

beforeEach(() => {
  sent = [];
  answer = () => unsettledFuture();
  timeouts = [];
  globalThis.setTimeout = ((run: () => void, ms: number) => {
    return timeouts.push({run, ms, cleared: false}) - 1;
  }) as typeof setTimeout;
  globalThis.clearTimeout = ((id: number) => {
    timeouts[id].cleared = true;
  }) as typeof clearTimeout;
  window.SERVER_SIDE_RENDER = {
    requestDataBatch: (keys: DataKey[]) => {
      sent.push(keys);
      return answer();
    },
  } as any;
});

afterEach(() => {
  globalThis.setTimeout = realSetTimeout;
  globalThis.clearTimeout = realClearTimeout;
  window.INITIAL_DATA = undefined;
  window.SERVER_SIDE_RENDER = undefined;
});

test('an error from the server render rejects the same request without fetching', () => {
  window.INITIAL_DATA = [
    [{method: 'test.Service/Echo', request: 'cow'}, {kind: 'http_error', code: 404}],
  ];
  const requestor = newRequestor();

  const future = requestor.requestData('test.Service/Echo', {value: 'cow'});

  expect(future.finished).toEqual(true);
  expect(future.ok).toEqual(false);
  const error = future.error() as DataRequestError;
  expect(error).toBeInstanceOf(DataRequestError);
  expect(error.failure).toEqual({kind: 'http_error', code: 404});
  expect(sent).toEqual([]);
});

test('an error from the server render only answers once', () => {
  window.INITIAL_DATA = [
    [{method: 'test.Service/Echo', request: 'cow'}, {kind: 'http_error', code: 404}],
  ];
  const requestor = newRequestor();

  requestor.requestData('test.Service/Echo', {value: 'cow'});
  const retry = requestor.requestData('test.Service/Echo', {value: 'cow'});

  expect(retry.finished).toEqual(false);
  expect(sent).toEqual([[{method: 'test.Service/Echo', request: 'cow'}]]);
});

test('an error from the server render leaves other requests alone', () => {
  window.INITIAL_DATA = [
    [{method: 'test.Service/Echo', request: 'cow'}, {kind: 'http_error', code: 404}],
  ];
  const requestor = newRequestor();

  const future = requestor.requestData('test.Service/Echo', {value: 'moo'});

  expect(future.finished).toEqual(false);
  expect(sent).toEqual([[{method: 'test.Service/Echo', request: 'moo'}]]);
});

test('a failed batch reaches middleware as a network_error', async () => {
  const cause = new TypeError('Failed to fetch');
  answer = () => rejectedFuture(cause);
  const requestor = newRequestor();
  const seen: Response<unknown>[] = [];
  requestor.addMiddleware({
    onResponse(method, request, response) {
      seen.push(response);
      return resolvedFuture(response);
    },
  });

  const future = requestor.requestData('test.Service/Echo', {value: 'cow'});

  await expect(future).rejects.toEqual(
      new DataRequestError('test.Service/Echo', {kind: 'network_error', cause}));
  expect(seen).toEqual([{kind: 'network_error', cause}]);
});

test('a server error reaches middleware as an http_error', async () => {
  answer = () => resolvedFuture([{kind: 'http_error', code: 503}]);
  const requestor = newRequestor();
  const seen: Response<unknown>[] = [];
  requestor.addMiddleware({
    onResponse(method, request, response) {
      seen.push(response);
      return resolvedFuture(response);
    },
  });

  const future = requestor.requestData('test.Service/Echo', {value: 'cow'});

  await expect(future).rejects.toEqual(
      new DataRequestError('test.Service/Echo', {kind: 'http_error', code: 503}));
  expect(seen).toEqual([{kind: 'http_error', code: 503}]);
});

test('middleware can answer a failed request', async () => {
  answer = () => rejectedFuture(new Error('offline'));
  const requestor = newRequestor();
  requestor.addMiddleware({
    onResponse() {
      return resolvedFuture(
        {kind: 'result', value: {$typeName: 'google.protobuf.StringValue', value: 'kept'}});
    },
  });

  const future = requestor.requestData('test.Service/Echo', {value: 'cow'});

  await expect(future).resolves.toMatchObject({value: 'kept'});
});

test('a request past its timeout fails', async () => {
  const requestor = newRequestor(() => 5000);

  const future = requestor.requestData('test.Service/Echo', {value: 'cow'});
  expect(timeouts.map(({ms}) => ms)).toEqual([5000]);
  timeouts[0].run();

  await expect(future).rejects.toEqual(
      new DataRequestError('test.Service/Echo', {kind: 'timeout_error', timeoutMs: 5000}));
});

test('a request answered before its timeout gets the answer', () => {
  answer = () => resolvedFuture([{kind: 'result', value: 'moo'}]);
  const requestor = newRequestor(() => 5000);

  const future = requestor.requestData('test.Service/Echo', {value: 'cow'});

  expect(future.finished).toEqual(true);
  expect(future.value()).toMatchObject({value: 'moo'});
});

test('an answer before the timeout clears the timer', async () => {
  let respond!: (responses: ServerResponse[]) => void;
  answer = () => asFuture(new Promise(resolve => { respond = resolve; }));
  const requestor = newRequestor(() => 5000);

  const future = requestor.requestData('test.Service/Echo', {value: 'cow'});
  respond([{kind: 'result', value: 'moo'}]);

  await expect(future).resolves.toMatchObject({value: 'moo'});
  expect(timeouts.map(({cleared}) => cleared)).toEqual([true]);
});

test('an answer that is already in sets no timer', () => {
  answer = () => resolvedFuture([{kind: 'result', value: 'moo'}]);
  const requestor = newRequestor(() => 5000);

  requestor.requestData('test.Service/Echo', {value: 'cow'});

  expect(timeouts).toEqual([]);
});

test('a method without a timeout waits', () => {
  const requestor = newRequestor();

  const future = requestor.requestData('test.Service/Echo', {value: 'cow'});

  expect(timeouts).toEqual([]);
  expect(future.finished).toEqual(false);
});
