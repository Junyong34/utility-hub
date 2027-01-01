import { createWallet } from './coin-wallet.ts';
import { DOLL_IDS } from './dolls.ts';
import { MACHINE_IDS, type MachineId } from './machines.ts';
import { createProgress, type Progress } from './progress.ts';
import { QUEST_ROWS, type QuestBoard } from './quest.ts';
import { NEW_REFILL } from './refill.ts';
import { COLLECTIONS } from './shop.ts';

type Fields = Readonly<Record<string, unknown>>;

/** 저장할 글. 넣어 둔 동전은 미리 wallet에 돌려 놓고 부른다. */
export function writeSave({
  wallet,
  refill,
  board,
  shelf,
  completions,
  paidCollections,
}: Progress): string {
  return JSON.stringify({
    coins: wallet.coins,
    refill,
    board,
    shelf,
    completions,
    paidCollections,
  });
}

function toFields(value: unknown): Fields {
  return typeof value === 'object' && value !== null ? (value as Fields) : {};
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

function readBoard(value: unknown): QuestBoard | null {
  const { rows, isSeen } = toFields(value);
  if (!Array.isArray(rows) || rows.length !== QUEST_ROWS.length) return null;
  const machines = new Set<MachineId>();
  const read = rows.map((row: unknown, index) => {
    const { goals } = QUEST_ROWS[index];
    if (!Array.isArray(row) || row.length !== goals.length) return null;
    const cells = row.flatMap((cell: unknown) => {
      const { machine, goal, caught } = toFields(cell);
      const id = MACHINE_IDS.find(known => known === machine);
      if (!id || machines.has(id) || !isCount(goal) || !isCount(caught))
        return [];
      machines.add(id);
      return [{ machine: id, goal, caught: Math.min(goal, caught) }];
    });
    const savedGoals = cells.map(({ goal }) => goal).sort((a, b) => a - b);
    return savedGoals.join() === goals.join() ? cells : null;
  });
  const valid = read.filter(row => row !== null);
  return valid.length === QUEST_ROWS.length
    ? { rows: valid, isSeen: isSeen === true }
    : null;
}

/** 저장한 글을 읽는다. 망가진 항목만 처음 값으로 돌리고 나머지는 살린다. */
export function readSave(text: string | null, random: () => number): Progress {
  const fresh = createProgress(random);
  if (text === null) return fresh;
  let saved: Fields;
  try {
    saved = toFields(JSON.parse(text));
  } catch {
    return fresh;
  }
  const { taken, readyAt } = toFields(saved.refill);
  const shelf = Array.isArray(saved.shelf) ? saved.shelf : [];
  const paid = Array.isArray(saved.paidCollections)
    ? saved.paidCollections
    : [];
  return {
    wallet: isCount(saved.coins) ? createWallet(saved.coins) : fresh.wallet,
    refill: isCount(taken)
      ? { taken, readyAt: isCount(readyAt) ? readyAt : null }
      : NEW_REFILL,
    board: readBoard(saved.board) ?? fresh.board,
    shelf: DOLL_IDS.filter(id => shelf.includes(id)),
    completions: isCount(saved.completions) ? saved.completions : 0,
    paidCollections: COLLECTIONS.map(({ id }) => id).filter(id =>
      paid.includes(id)
    ),
  };
}
