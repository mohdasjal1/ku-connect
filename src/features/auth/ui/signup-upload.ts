import type { ApiResult } from "@/lib/api-client";

// POST /api/auth/signup with upload progress. fetch() cannot report upload progress, and the approved
// S03 "Uploading" state shows a percentage and Cancel, so this uses XMLHttpRequest.

export type SignupResponse = { user: { name: string } };
export type SubmitSignup = (
  form: FormData,
  onProgress: (percent: number) => void,
) => { promise: Promise<ApiResult<SignupResponse>>; cancel: () => void };

const NETWORK = { code: "NETWORK", message: "We couldn't reach KU Connect. Check your connection and try again." };
const SERVER = { code: "SERVER_ERROR", message: "Something went wrong on our side. Please try again." };

export const xhrSubmitSignup: SubmitSignup = (form, onProgress) => {
  const xhr = new XMLHttpRequest();
  const promise = new Promise<ApiResult<SignupResponse>>((resolve) => {
    xhr.open("POST", "/api/auth/signup");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve({ ok: true, status: xhr.status, data: body as SignupResponse });
      } else {
        const err = (body as { error?: { code: string; message: string; fields?: Record<string, string> } } | null)?.error;
        resolve({ ok: false, status: xhr.status, error: err?.code ? err : SERVER });
      }
    };
    xhr.onerror = () => resolve({ ok: false, status: 0, error: NETWORK });
    xhr.onabort = () => resolve({ ok: false, status: 0, error: { code: "ABORTED", message: "Upload cancelled." } });
    xhr.send(form);
  });
  return { promise, cancel: () => xhr.abort() };
};
