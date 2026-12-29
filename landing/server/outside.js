export const LIMITS = { turnstile: 5000, slots: 5000, booking: 8000 };

export const reach = async (url, init, limit) => {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(limit) });
  } catch {
    return null;
  }
};

export const readJson = async (response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};
