let requested = false;
export function requestOnce() { requested = true; }
export function consumeRequest() {
  const pending = requested;
  requested = false;
  return pending;
}
