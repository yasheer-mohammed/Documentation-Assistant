export type ApiSuccess<T> = { success: true; data: T };
export type ApiFailure = {
  success: false;
  error: { message: string; [key: string]: unknown };
};

export async function apiRequest<T>(
  input: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(input, init);
  const payload = (await response.json()) as ApiSuccess<T> | ApiFailure;

  if (!payload.success) {
    throw new Error(payload.error?.message || "Request failed.");
  }

  return payload.data;
}
