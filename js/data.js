// Loads subject/question data from the JSON files in /data.

const SUBJECT_FILES = ['data/ias.json', 'data/itsm.json'];

export async function loadSubjects() {
  const subjects = await Promise.all(
    SUBJECT_FILES.map(async url => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
      return res.json();
    })
  );
  // UI state per subject: which terms are selected (Final by default) and shuffle.
  return subjects.map(s => ({ ...s, sel: s.terms.map((_, k) => k === s.terms.length - 1), shuffle: false }));
}
