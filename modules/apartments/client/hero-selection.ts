const storageKey = 'zento:hero-apartment';

export function openApartment(id: string) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ id, at: Date.now() }));
  } catch {
    // The search page remains available when tab storage is disabled.
  }
  window.location.assign('/home-buying/apartments');
}

export function consumeHeroSelection() {
  try {
    const value = sessionStorage.getItem(storageKey);
    if (!value) return null;
    sessionStorage.removeItem(storageKey);
    const { id, at } = JSON.parse(value);
    return typeof id === 'string' &&
      typeof at === 'number' &&
      Math.abs(Date.now() - at) < 60000
      ? id
      : null;
  } catch {
    return null;
  }
}
