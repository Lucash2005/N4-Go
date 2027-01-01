const MAX_PASSWORD_CHARS = 72;

export function passwordWithinLimit(password: string): boolean {
  return password.length > 0 && password.length <= MAX_PASSWORD_CHARS;
}

export async function withPasswordCheck<T>(work: () => Promise<T>): Promise<T> {
  return work();
}
