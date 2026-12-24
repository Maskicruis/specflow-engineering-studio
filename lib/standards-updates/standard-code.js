/**
 * Normalize standard numbers for exact matching between the local SpecFlow
 * ledger and the official standards snapshot.
 *
 * The source titles are messy: they may carry a leading sequence number, use
 * full-width punctuation, omit the slash in NB/T or DL/T, split "DL T", use
 * "_" or "+" as separators, or use several dash characters.  Only the standard
 * number grammar is normalized here; titles are never rewritten.
 */

const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D\u007E\uFF5E\u301C]/g
const SLASHES = /[\uFF0F\u2215\u2044]/g

/**
 * Normalize text for standard-number recognition.
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeCodeText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toUpperCase()
    .replace(DASHES, '-')
    .replace(SLASHES, '/')
    .replace(/_/g, ' ')
    .replace(/\s*\+\s*/g, ' ')
    .replace(/[ \t\u3000]+/g, ' ')
    .trim()
}

/**
 * Extract canonical standard numbers from one free-text field.
 *
 * Examples:
 *   "45 DLT 559-2007 ..."                     -> ["DL/T 559-2007"]
 *   "NBT 32031-2025 ..."                      -> ["NB/T 32031-2025"]
 *   "NBT10928—2022++..."                      -> ["NB/T 10928-2022"]
 *   "DL／T+5892—2024+..."                     -> ["DL/T 5892-2024"]
 *   "DB32T 4682-2024 ..."                     -> ["DB32/T 4682-2024"]
 *   "GB 20052-2024 ..."                       -> ["GB 20052-2024"]
 *   "GBT 19963.1-2021 ..."                    -> ["GB/T 19963.1-2021"]
 *
 * @param {unknown} value
 * @returns {string[]} canonical codes in occurrence order, deduplicated
 */
export function extractStandardCodes(value) {
  const text = normalizeCodeText(value)
  const pattern = /(?<![A-Z0-9])(T\/CEC|GB|DL|NB|DB\d{2}|JGJ|CJJ|JB|SH|HG|SY|YD|JTS|TB|CECS)(?:\s*[/\-]?\s*([TZ]))?\s*-?\s*(\d{1,5}(?:\.\d+)?)\s*-\s*((?:19|20)\d{2})(?!\d)/g
  const found = []
  let match
  while ((match = pattern.exec(text)) !== null) {
    const suffix = match[2] ? `/${match[2]}` : ''
    const code = `${match[1]}${suffix} ${match[3]}-${match[4]}`
    if (!found.includes(code)) found.push(code)
  }
  return found
}

/**
 * First standard number in a title, falling back to the file name only when
 * the title produced none.  (A title can mention an older code in parentheses
 * after the current code; the first occurrence is the document's own code.)
 * @param {...unknown} fields
 * @returns {string|null}
 */
export function primaryStandardCode(...fields) {
  for (const field of fields) {
    const codes = extractStandardCodes(field)
    if (codes.length > 0) return codes[0]
  }
  return null
}
