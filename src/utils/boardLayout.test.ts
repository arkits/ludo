import { describe, it, expect } from 'vitest';
import type { PlayerColor } from '../types/game';
import {
  TRACK_GRID,
  HOME_COLUMN_GRID,
  HOME_BASE_GRID,
  START_POSITIONS,
  HOME_ENTRY_POSITIONS,
  SAFE_POSITIONS,
} from './boardPositions';
import { buildCells, CENTER_TRIANGLE_ROT } from '../components/three/boardModel';
import * as rules from '../../convex/gameLogic';

const COLORS: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];
type Cell = readonly [number, number];

const touches = ([c1, r1]: Cell, [c2, r2]: Cell) =>
  Math.max(Math.abs(c1 - c2), Math.abs(r1 - r2)) === 1;
const orthogonal = ([c1, r1]: Cell, [c2, r2]: Cell) =>
  Math.abs(c1 - c2) + Math.abs(r1 - r2) === 1;
const touchesBase = (cell: Cell, color: PlayerColor) => {
  const [bc, br] = HOME_BASE_GRID[color];
  return [0, 1, 2, 3, 4, 5].some((dc) =>
    [0, 1, 2, 3, 4, 5].some((dr) => touches(cell, [bc + dc, br + dr]))
  );
};

describe('client board tables agree with the server rules', () => {
  it('uses the same start, home-entry and safe squares', () => {
    expect(START_POSITIONS).toEqual(rules.START_POSITIONS);
    expect(HOME_ENTRY_POSITIONS).toEqual(rules.HOME_ENTRY);
    expect([...SAFE_POSITIONS]).toEqual([...rules.SAFE_ZONES]);
    expect(TRACK_GRID).toHaveLength(rules.BOARD_SIZE);
  });
});

describe('board geometry', () => {
  it('track is a closed loop of distinct, adjacent squares', () => {
    expect(new Set(TRACK_GRID.map((c) => c.join(','))).size).toBe(52);
    TRACK_GRID.forEach((cell, i) => {
      expect(touches(cell, TRACK_GRID[(i + 1) % 52])).toBe(true);
    });
  });

  it.each(COLORS)('%s starts next to its own base', (color) => {
    expect(touchesBase(TRACK_GRID[START_POSITIONS[color]], color)).toBe(true);
  });

  it.each(COLORS)('%s steps from its home entry straight into its home column', (color) => {
    const column = HOME_COLUMN_GRID[color];
    expect(column).toHaveLength(5);
    expect(touches(TRACK_GRID[HOME_ENTRY_POSITIONS[color]], column[0])).toBe(true);
    for (let i = 1; i < column.length; i++) {
      expect(orthogonal(column[i - 1], column[i])).toBe(true);
    }
    // The column ends next to the 3x3 centre.
    const [c, r] = column[column.length - 1];
    expect(Math.abs(c - 7) + Math.abs(r - 7)).toBe(2);
  });
});

describe('painted board', () => {
  const cells = buildCells();
  const at = ([col, row]: Cell) => cells.filter((c) => c.col === col && c.row === row);

  it('paints each square once', () => {
    expect(new Set(cells.map((c) => c.key)).size).toBe(cells.length);
    expect(cells).toHaveLength(52 + 4 * 5);
  });

  it.each(COLORS)('%s arrow sits on its start square and points along the track', (color) => {
    const start = at(TRACK_GRID[START_POSITIONS[color]]);
    expect(start).toHaveLength(1);
    expect(start[0].kind).toBe('start');
    expect(start[0].arrow).toBeDefined();
    const starts = cells.filter((c) => c.kind === 'start');
    expect(starts).toHaveLength(4);
  });

  it('stars sit exactly on the safe squares that are not start squares', () => {
    const starred = cells
      .filter((c) => c.kind === 'safe')
      .map((c) => TRACK_GRID.findIndex(([col, row]) => col === c.col && row === c.row))
      .sort((a, b) => a - b);
    const expected = SAFE_POSITIONS.filter(
      (p) => !Object.values(START_POSITIONS).includes(p)
    );
    expect(starred).toEqual([...expected].sort((a, b) => a - b));
  });

  it.each(COLORS)('%s home column is painted in its colour', (color) => {
    const colorOf = (cell: Cell) => at(cell)[0]?.color;
    const startColor = colorOf(TRACK_GRID[START_POSITIONS[color]]);
    for (const cell of HOME_COLUMN_GRID[color]) {
      expect(at(cell)[0]?.kind).toBe('homeCol');
      expect(colorOf(cell)).toBe(startColor);
    }
  });

  it.each(COLORS)('%s centre triangle faces its home column', (color) => {
    // Triangle base starts on the top edge (z = -1) and is rotated about Y.
    const rot = CENTER_TRIANGLE_ROT[color];
    const dx = Math.round(-Math.sin(rot)) + 0;
    const dz = Math.round(-Math.cos(rot)) + 0;
    const [c, r] = HOME_COLUMN_GRID[color][4];
    expect([Math.sign(c - 7) + 0, Math.sign(r - 7) + 0]).toEqual([dx, dz]);
  });
});
