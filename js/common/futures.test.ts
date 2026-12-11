import {asFuture, raceFutures, rejectedFuture, resolvedFuture, unsettledFuture} from './futures';

test('asFuture on resolved promise knows the value', async () => {
  const promise = Promise.resolve('cow');
  const future = asFuture(promise);
  expect(future.finished).toEqual(false);
  await promise.then(() => {});
  expect(future.finished).toEqual(true);
  expect(future.ok).toEqual(true);
  expect(() => future.error()).toThrow();
  expect(future.value()).toEqual('cow');
});

test('asFuture on resolved promise chains without extra waiting', async () => {
  const promise = Promise.resolve('cow');
  const future = asFuture(promise);
  expect(future.finished).toEqual(false);
  await promise.then(() => {});
  const future2 = future.then(s => s + s);
  expect(future2.finished).toEqual(true);
  expect(future2.ok).toEqual(true);
  expect(() => future2.error()).toThrow();
  expect(future2.value()).toEqual('cowcow');
});

test('asFuture on resolved promise chains a promise', async () => {
  const promise = Promise.resolve('cow');
  const future = asFuture(promise);
  expect(future.finished).toEqual(false);
  await promise.then(() => {});
  const future2 = future.then(s => Promise.resolve(s + s));
  expect(future2.finished).toEqual(false);
  await future2;
  expect(future2.finished).toEqual(true);
  expect(future2.ok).toEqual(true);
  expect(() => future2.error()).toThrow();
  expect(future2.value()).toEqual('cowcow');
});

test('resolved future rejects when then throws', () => {
  const future = resolvedFuture('cow').then(() => {
    throw 'noo';
  });
  expect(future.finished).toEqual(true);
  expect(future.ok).toEqual(false);
  expect(future.error()).toEqual('noo');
});

test('rejected future chains onRejected without extra waiting', () => {
  const future = rejectedFuture<string>('noo').then(s => s, e => `${e} but fine`);
  expect(future.finished).toEqual(true);
  expect(future.ok).toEqual(true);
  expect(future.value()).toEqual('noo but fine');
});

test('rejected future passes through then without onRejected', () => {
  const future = rejectedFuture<string>('noo').then(s => s + s);
  expect(future.finished).toEqual(true);
  expect(future.ok).toEqual(false);
  expect(future.error()).toEqual('noo');
});

test('resolved future passes through then without onResolved', () => {
  const future = resolvedFuture('cow').then(undefined, () => 'moo');
  expect(future.finished).toEqual(true);
  expect(future.ok).toEqual(true);
  expect(future.value()).toEqual('cow');
});

test('asFuture on rejected promise knows failure', async () => {
  const promise = Promise.reject('noo');
  const future = asFuture(promise);
  expect(future.finished).toEqual(false);
  await promise.catch(() => {}); // wait for the first promise to resolve
  expect(future.finished).toEqual(true);
  expect(future.ok).toEqual(false);
  expect(future.error()).toEqual('noo');
  expect(() => future.value()).toThrow();
});

test('asFuture on rejected promise can be saved with value', async () => {
  const promise = Promise.reject('noo');
  const future = asFuture(promise);
  expect(future.finished).toEqual(false);
  await promise.catch(() => {});
  const future2 = future.catch(() => 27);
  expect(future2.finished).toEqual(true);
  expect(future2.ok).toEqual(true);
  expect(() => future2.error()).toThrow();
  expect(future2.value()).toEqual(27);
});

test('asFuture ignores uncaught results', async () => {
  asFuture(Promise.reject('noo'));
  await Promise.resolve().then(() => {});
});


test('raceFutures settles now when a future already has', () => {
  const future = raceFutures([unsettledFuture<string>(), resolvedFuture('cow')]);
  expect(future.finished).toEqual(true);
  expect(future.value()).toEqual('cow');
});

test('raceFutures settles like the first future to settle', async () => {
  const future = raceFutures([unsettledFuture<string>(), asFuture(Promise.reject('noo'))]);
  await expect(future).rejects.toEqual('noo');
});

test('asFuture on a resolved future settles', async () => {
  await expect(asFuture(resolvedFuture('cow'))).resolves.toEqual('cow');
});

test('asFuture on a rejected future settles', async () => {
  await expect(asFuture(rejectedFuture('noo'))).rejects.toEqual('noo');
});
