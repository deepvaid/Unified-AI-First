/** The rows of a delimited file, blank lines left out. A quoted cell may hold the delimiter, a line break or a doubled quote. */
export function parseCsv(text: string, delimiter = ','): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const endCell = () => { row.push(cell.trim()); cell = '' }
  const endRow = () => {
    endCell()
    if (row.some(Boolean)) rows.push(row)
    row = []
  }
  const body = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < body.length; i++) {
    const char = body[i]!
    if (quoted) {
      if (char !== '"') cell += char
      else if (body[i + 1] === '"') { cell += '"'; i++ }
      else quoted = false
    } else if (char === '"' && !cell.trim()) { cell = ''; quoted = true }
    else if (char === delimiter) endCell()
    else if (char === '\n') endRow()
    else if (char !== '\r') cell += char
  }
  endRow()
  return rows
}
