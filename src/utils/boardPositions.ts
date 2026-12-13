import type { PlayerColor } from '../types/game';

const BOARD_SIZE = 600;
const CELL_SIZE = BOARD_SIZE / 15; // 40px per cell
const HOME_BASE_SIZE = CELL_SIZE * 6; // 240px

// Classic Ludo board layout (15x15 grid):
// - 52 squares in a cross-shaped path
// - Red: top-left corner, starts at position 0
// - Green: top-right corner, starts at position 13  
// - Yellow: bottom-right corner, starts at position 26
// - Blue: bottom-left corner, starts at position 39
// - Each color has 5 squares in their home column leading to center


// Helper to convert grid coordinates to pixel coordinates (center of cell)
function gridToPixel(col: number, row: number): { x: number; y: number } {
  return {
    x: col * CELL_SIZE + CELL_SIZE / 2,
    y: row * CELL_SIZE + CELL_SIZE / 2
  };
}

// The 52 track squares as [col, row] grid cells, clockwise from red's start.
// Row 0 is the top edge. Each colour starts on the arm that runs clockwise
// out of its own base, and its home column is the middle lane of that same
// arm, entered from the square just before its start.
export const TRACK_GRID: ReadonlyArray<readonly [number, number]> = [
  // 0-12: red start on the left arm, up the top arm, across the top
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0], [8, 0],
  // 13-25: green start on the top arm, down and along the right arm
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7], [14, 8],
  // 26-38: yellow start on the right arm, back and down the bottom arm
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14], [6, 14],
  // 39-51: blue start on the bottom arm, up and back along the left arm
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7], [0, 6],
];

const TRACK_POSITIONS = TRACK_GRID.map(([c, r]) => gridToPixel(c, r));

// Home column cells for each color (positions 52-56), outermost first.
export const HOME_COLUMN_GRID: Record<PlayerColor, ReadonlyArray<readonly [number, number]>> = {
  red: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  green: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  yellow: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  blue: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
};

const HOME_COLUMNS = Object.fromEntries(
  Object.entries(HOME_COLUMN_GRID).map(([color, cells]) => [
    color,
    cells.map(([c, r]) => gridToPixel(c, r)),
  ])
) as Record<PlayerColor, Array<{ x: number; y: number }>>;

// Top-left grid cell of each 6x6 home base.
export const HOME_BASE_GRID: Record<PlayerColor, readonly [number, number]> = {
  red: [0, 0],
  green: [9, 0],
  blue: [0, 9],
  yellow: [9, 9],
};

// Starting positions for each color on the main track.
// Must agree with convex/gameLogic.ts START_POSITIONS: Red=top-left (0),
// Green=top-right (13), Yellow=bottom-right (26), Blue=bottom-left (39).
export const START_POSITIONS: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

// Position after which each color enters their home column.
// This matches convex/gameLogic.ts HOME_ENTRY values.
export const HOME_ENTRY_POSITIONS: Record<PlayerColor, number> = {
  red: 51,    // Red enters home after position 51 (one before their start)
  green: 12,  // Green enters home after position 12
  yellow: 25, // Yellow enters home after position 25
  blue: 38,   // Blue enters home after position 38
};

export function getSquareCoordinates(position: number, color?: PlayerColor): { x: number; y: number } {
  if (position < 0) {
    return { x: 0, y: 0 }; // Invalid position
  }

  // Home column positions (52-56 for each color, 57 = finished)
  if (position >= 52 && position <= 57 && color) {
    const homeIndex = position - 52;
    if (homeIndex < HOME_COLUMNS[color].length) {
      return HOME_COLUMNS[color][homeIndex];
    }
    // Position 57 is the finish (should use getFinishedPosition instead)
    return gridToPixel(7.5, 7.5);
  }

  // Main track position
  if (position < 52) {
    return TRACK_POSITIONS[position];
  }

  // Default to center
  return gridToPixel(7.5, 7.5);
}

export function getHomePosition(color: PlayerColor, tokenId: number): { x: number; y: number } {
  // Home base positions (2x2 grid in corner bases)
  const basePositions: Record<PlayerColor, { x: number; y: number }> = {
    red: { x: HOME_BASE_SIZE / 2, y: HOME_BASE_SIZE / 2 },
    green: { x: BOARD_SIZE - HOME_BASE_SIZE / 2, y: HOME_BASE_SIZE / 2 },
    blue: { x: HOME_BASE_SIZE / 2, y: BOARD_SIZE - HOME_BASE_SIZE / 2 },
    yellow: { x: BOARD_SIZE - HOME_BASE_SIZE / 2, y: BOARD_SIZE - HOME_BASE_SIZE / 2 },
  };

  const offsets = [
    { x: -CELL_SIZE * 0.8, y: -CELL_SIZE * 0.8 },
    { x: CELL_SIZE * 0.8, y: -CELL_SIZE * 0.8 },
    { x: -CELL_SIZE * 0.8, y: CELL_SIZE * 0.8 },
    { x: CELL_SIZE * 0.8, y: CELL_SIZE * 0.8 },
  ];

  const base = basePositions[color];
  const offset = offsets[tokenId] || offsets[0];

  return {
    x: base.x + offset.x,
    y: base.y + offset.y,
  };
}

export function getFinishedPosition(color: PlayerColor, tokenId: number): { x: number; y: number } {
  // Finished tokens arranged in center area
  const centerX = BOARD_SIZE / 2;
  const centerY = BOARD_SIZE / 2;
  
  // Offset based on color to place in the correct triangle
  const colorOffsets: Record<PlayerColor, { x: number; y: number }> = {
    red: { x: -CELL_SIZE * 0.5, y: 0 },
    green: { x: 0, y: -CELL_SIZE * 0.5 },
    yellow: { x: CELL_SIZE * 0.5, y: 0 },
    blue: { x: 0, y: CELL_SIZE * 0.5 },
  };

  const colorOffset = colorOffsets[color];
  
  // Small offset for each token to avoid overlap
  const tokenOffsets = [
    { x: -5, y: -5 },
    { x: 5, y: -5 },
    { x: -5, y: 5 },
    { x: 5, y: 5 },
  ];
  const tokenOffset = tokenOffsets[tokenId] || tokenOffsets[0];

  return {
    x: centerX + colorOffset.x + tokenOffset.x,
    y: centerY + colorOffset.y + tokenOffset.y,
  };
}

// Convert a position to the actual track position for a given color
export function getTrackPosition(color: PlayerColor, steps: number): number {
  const startPos = START_POSITIONS[color];
  return (startPos + steps) % 52;
}

// Safe squares: start positions and star squares.
// Must agree with convex/gameLogic.ts SAFE_ZONES.
export const SAFE_POSITIONS: readonly number[] = [0, 8, 13, 21, 26, 34, 39, 47];

export function isSafePosition(position: number): boolean {
  return SAFE_POSITIONS.includes(position % 52);
}
