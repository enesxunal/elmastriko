// One interval and one focus listener for all subscribers, with no server timer.
export function createSharedTicker(start: (notify: () => void) => () => void) {
  const listeners = new Set<() => void>();
  let stop: (() => void) | undefined;
  const notify = () => { for (const listener of [...listeners]) listener(); };
  return (listener: () => void) => {
    const entry = () => listener();
    listeners.add(entry);
    if (!stop) stop = start(notify);
    return () => {
      listeners.delete(entry);
      if (!listeners.size && stop) { stop(); stop = undefined; }
    };
  };
}
