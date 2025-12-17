const STORAGE_KEY = "tour_ease_draft_stops"

export function getDraftStops() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function setDraftStops(stops) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stops ?? []))
  } catch {
    // ignore
  }
}

export function clearDraftStops() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}


