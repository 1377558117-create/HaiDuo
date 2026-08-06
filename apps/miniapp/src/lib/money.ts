export function formatFen(value: number): string {
  const yuan = Math.trunc(value / 100)
  const fen = Math.abs(value % 100)
  return fen === 0 ? `${yuan}` : `${yuan}.${fen.toString().padStart(2, '0')}`
}
