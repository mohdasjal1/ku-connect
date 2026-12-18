// After sign-in or sign-up we do a full page load, so the proxy and server components see the new
// session cookie straight away. Injected into the forms so tests can assert the destination.
export type Navigate = (path: string) => void;

export const hardNavigate: Navigate = (path) => {
  window.location.assign(path);
};
