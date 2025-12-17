const STORAGE_KEY = "tour_ease_draft_form"

export function getDraftTourForm() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setDraftTourForm(formData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(formData ?? {}))
  } catch {
    // ignore
  }
}

export function clearDraftTourForm() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

