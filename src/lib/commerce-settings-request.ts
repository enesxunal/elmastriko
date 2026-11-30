// Share only concurrent reads. A new request after completion always fetches fresh settings.
export function createInFlightReader<T>(read: () => Promise<T>) {
  let pending: Promise<T> | undefined;
  return () => {
    if (pending) return pending;
    const request = Promise.resolve().then(read);
    pending = request;
    const clear = () => { if (pending === request) pending = undefined; };
    void request.then(clear, clear);
    return request;
  };
}
