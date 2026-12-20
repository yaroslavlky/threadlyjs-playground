export function summarize(query) {
  let matches = 0
  for (let id = 1; id <= 1_000_000; id++) {
    if (String(id).includes(query)) matches++
  }
  return matches
}
