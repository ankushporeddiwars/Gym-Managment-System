/** How many members one drawing stands for (1, 2, 5, 10, 20 …), so that at most `most` drawings are needed. */
export function membersPerDrawing(members: number, most: number): number {
  for (let power = 1; ; power *= 10) {
    for (const step of [1, 2, 5]) {
      if (members <= most * step * power) {
        return step * power;
      }
    }
  }
}

/** The drawings for a number of members. Nobody is left out: a small group still gets one. */
export const drawings = (members: number, per: number): number[] =>
  Array.from({ length: members ? Math.max(1, Math.round(members / per)) : 0 }, (_, i) => i);
