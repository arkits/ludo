import type { PlayerColor } from '../../types/game';
import {
  TRACK_GRID,
  HOME_COLUMN_GRID,
  HOME_BASE_GRID,
  START_POSITIONS,
  SAFE_POSITIONS,
} from '../../utils/boardPositions';

export const BOARD_TOP = 0.15; // y of the playing surface

export const TOKEN_COLORS: Record<PlayerColor, { main: string; dark: string; light: string }> = {
  red: { main: '#e74c3c', dark: '#c0392b', light: '#f5b7b1' },
  green: { main: '#27ae60', dark: '#1e8449', light: '#a9dfbf' },
  yellow: { main: '#f1c40f', dark: '#d4ac0d', light: '#f9e79f' },
  blue: { main: '#3498db', dark: '#2980b9', light: '#aed6f1' },
};

export interface CellSpec {
  key: string;
  col: number; // 0..14 grid
  row: number;
  color: string;
  kind: 'track' | 'homeCol' | 'start' | 'safe';
  arrow?: 'up' | 'down' | 'left' | 'right';
}

const ARROW_DIRS: Record<string, CellSpec['arrow']> = {
  '1,0': 'right',
  '-1,0': 'left',
  '0,1': 'down',
  '0,-1': 'up',
};

// The paint is generated from the same tables the pawns move on
// (utils/boardPositions.ts), so the start arrows, stars and home columns
// always sit where the rules put them. Each start arrow points the way
// pawns travel out of it.
export function buildCells(): CellSpec[] {
  const paper = '#f7f3e3';
  const colors = Object.keys(START_POSITIONS) as PlayerColor[];
  const cells: CellSpec[] = TRACK_GRID.map(([col, row], pos) => {
    const owner = colors.find((c) => START_POSITIONS[c] === pos);
    const base = { key: `${col}-${row}`, col, row };
    if (owner) {
      const [nc, nr] = TRACK_GRID[(pos + 1) % TRACK_GRID.length];
      return {
        ...base,
        color: TOKEN_COLORS[owner].main,
        kind: 'start' as const,
        arrow: ARROW_DIRS[`${nc - col},${nr - row}`],
      };
    }
    return { ...base, color: paper, kind: SAFE_POSITIONS.includes(pos) ? 'safe' as const : 'track' as const };
  });
  for (const color of colors) {
    for (const [col, row] of HOME_COLUMN_GRID[color]) {
      cells.push({ key: `${col}-${row}`, col, row, color: TOKEN_COLORS[color].main, kind: 'homeCol' });
    }
  }
  return cells;
}

export const HOME_BASES: Array<{ color: PlayerColor; col: number; row: number }> = (
  Object.entries(HOME_BASE_GRID) as Array<[PlayerColor, readonly [number, number]]>
).map(([color, [col, row]]) => ({ color, col, row }));

// Side of the centre each colour's home column runs into, as a Y rotation
// for the centre triangle (0 = top edge).
export const CENTER_TRIANGLE_ROT: Record<PlayerColor, number> = {
  green: 0,
  yellow: -Math.PI / 2,
  blue: Math.PI,
  red: Math.PI / 2,
};
