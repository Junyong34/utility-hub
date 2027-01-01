import { MACHINES, MACHINE_IDS, type MachineId } from './machines.ts';

export interface QuestCell {
  machine: MachineId;
  /** 이 기계에서 뽑을 인형 수 */
  goal: number;
  caught: number;
}

export type QuestRow = readonly QuestCell[];

/** 가로 한 줄이 퀘스트 하나인 빙고판 */
export interface QuestBoard {
  rows: readonly QuestRow[];
  /** 빙고판을 한 번이라도 펼쳐 봤는지. 보기 전에는 화살표로 알린다. */
  isSeen: boolean;
}

/** 줄마다 칸의 목표와 다 채웠을 때 주는 동전. 대충 해도 쓴 동전보다 조금 더 받는다. */
export const QUEST_ROWS = [
  { goals: [1, 1, 1], coins: 8 },
  { goals: [1, 1, 2], coins: 10 },
  { goals: [2, 2, 2], coins: 15 },
] as const;

/** 인형이 크고 집게가 약한 기계에서는 하나만 시킨다. */
function isHard(machine: MachineId): boolean {
  return MACHINES[machine].claw.gripRatio < 1;
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const shuffled = [...items];
  for (let last = shuffled.length - 1; last > 0; last -= 1) {
    const pick = Math.floor(random() * (last + 1));
    [shuffled[last], shuffled[pick]] = [shuffled[pick], shuffled[last]];
  }
  return shuffled;
}

/**
 * 서로 다른 기계 아홉 대로 세 줄을 만든다.
 * 지난 빙고판에 없던 기계부터 넣어서, 새로 들여놓은 기계도 다음 빙고판에는 꼭 나온다.
 */
export function createQuestBoard(
  random: () => number,
  last: QuestBoard | null = null
): QuestBoard {
  const size = QUEST_ROWS.flatMap(({ goals }) => goals).length;
  const mixed = shuffle(MACHINE_IDS, random);
  const isNew = (machine: MachineId) => !last || !findCell(last, machine);
  const machines = shuffle(
    [...mixed.filter(isNew), ...mixed.filter(machine => !isNew(machine))].slice(
      0,
      size
    ),
    random
  );
  const take = (goal: number): MachineId => {
    const index =
      goal > 1 ? machines.findIndex(machine => !isHard(machine)) : 0;
    return machines.splice(index, 1)[0];
  };
  // 두 개를 뽑을 기계부터 고르고, 남은 기계로 한 개짜리 칸을 채운다.
  const cells = QUEST_ROWS.map(({ goals }) => goals.map(goal => ({ goal })));
  const byGoal = cells.flat().sort((a, b) => b.goal - a.goal);
  const machineOf = new Map(
    byGoal.map(cell => [cell, take(cell.goal)] as const)
  );
  return {
    rows: cells.map(row =>
      shuffle(
        row.map(cell => ({
          machine: machineOf.get(cell)!,
          goal: cell.goal,
          caught: 0,
        })),
        random
      )
    ),
    isSeen: false,
  };
}

export function isCellDone({ goal, caught }: QuestCell): boolean {
  return caught >= goal;
}

export function isRowDone(row: QuestRow): boolean {
  return row.every(isCellDone);
}

export function findCell(
  { rows }: QuestBoard,
  machine: MachineId
): QuestCell | null {
  return rows.flat().find(cell => cell.machine === machine) ?? null;
}

/** 기계에서 뽑은 수를 더하고, 이번에 다 채운 줄의 번호를 함께 돌려준다. */
export function countCatch(
  board: QuestBoard,
  machine: MachineId,
  caught: number
): { board: QuestBoard; clearedRows: readonly number[] } {
  const rows = board.rows.map(row =>
    row.map(cell =>
      cell.machine === machine
        ? { ...cell, caught: Math.min(cell.goal, cell.caught + caught) }
        : cell
    )
  );
  return {
    board: { ...board, rows },
    clearedRows: rows.flatMap((row, index) =>
      isRowDone(row) && !isRowDone(board.rows[index]) ? [index] : []
    ),
  };
}
