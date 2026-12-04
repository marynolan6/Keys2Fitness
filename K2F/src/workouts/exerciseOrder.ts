export type RowFrame = { y: number; height: number };

// Cross halfway into a neighbor before opening a space there. Rows can wrap at different heights.
export function exerciseDropIndex(rows: readonly RowFrame[], from: number, dy: number) {
  const source = rows[from];
  let to = from;
  if (dy > 0) {
    const bottom = source.y + source.height + dy;
    while (to + 1 < rows.length && bottom >= rows[to + 1].y + rows[to + 1].height / 2) to++;
  } else if (dy < 0) {
    const top = source.y + dy;
    while (to > 0 && top <= rows[to - 1].y + rows[to - 1].height / 2) to--;
  }
  return to;
}
