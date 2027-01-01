import { createWallet, type CoinWallet } from './coin-wallet.ts';
import { DOLL_IDS, type DollId } from './dolls.ts';
import type { MachineId } from './machines.ts';
import {
  QUEST_ROWS,
  countCatch,
  createQuestBoard,
  isRowDone,
  type QuestBoard,
} from './quest.ts';
import { NEW_REFILL, type Purse } from './refill.ts';
import { COLLECTIONS, countCollected } from './shop.ts';

/** 묶음 하나를 처음 다 모았을 때 */
export const COLLECTION_COINS = 5;
/** 진열장을 다 채웠을 때 */
export const SHELF_COINS = 50;

/** 다시 와도 이어지는 것. 브라우저에 저장한다. */
export interface Progress extends Purse {
  board: QuestBoard;
  /** 진열장에 놓인 종류. DOLL_IDS 순서로 둔다. */
  shelf: readonly DollId[];
  /** 진열장을 다 채운 횟수. 비워도 남는다. */
  completions: number;
  /** 보상을 받은 묶음. 비우고 다시 모아도 또 주지 않는다. */
  paidCollections: readonly string[];
}

export type Reward =
  | { kind: 'quest'; row: number; isBoardDone: boolean; coins: number }
  | { kind: 'collection'; name: string; coins: number }
  | { kind: 'shelf'; completions: number; coins: number };

export function createProgress(random: () => number): Progress {
  return {
    wallet: createWallet(),
    refill: NEW_REFILL,
    board: createQuestBoard(random),
    shelf: [],
    completions: 0,
    paidCollections: [],
  };
}

function addCoins(wallet: CoinWallet, rewards: readonly Reward[]): CoinWallet {
  const earned = rewards.reduce((sum, { coins }) => sum + coins, 0);
  return earned > 0 ? { ...wallet, coins: wallet.coins + earned } : wallet;
}

/** 한 판에서 뽑은 인형을 진열장과 퀘스트에 더하고, 이번에 받은 보상을 함께 돌려준다. */
export function recordCatch(
  progress: Progress,
  machine: MachineId,
  caught: readonly DollId[],
  random: () => number
): { progress: Progress; rewards: readonly Reward[] } {
  if (caught.length === 0) return { progress, rewards: [] };
  const { board, clearedRows } = countCatch(
    progress.board,
    machine,
    caught.length
  );
  const isBoardDone = board.rows.every(isRowDone);
  const collected = new Set([...progress.shelf, ...caught]);
  const isShelfFilled =
    collected.size === DOLL_IDS.length &&
    progress.shelf.length < DOLL_IDS.length;
  const completions = progress.completions + (isShelfFilled ? 1 : 0);
  const filled = COLLECTIONS.filter(
    collection =>
      !progress.paidCollections.includes(collection.id) &&
      countCollected(collection, collected) === collection.dollIds.length
  );
  const rewards: Reward[] = [
    ...clearedRows.map(row => ({
      kind: 'quest' as const,
      row,
      isBoardDone,
      coins: QUEST_ROWS[row].coins,
    })),
    ...filled.map(({ name }) => ({
      kind: 'collection' as const,
      name,
      coins: COLLECTION_COINS,
    })),
    ...(isShelfFilled
      ? [{ kind: 'shelf' as const, completions, coins: SHELF_COINS }]
      : []),
  ];
  return {
    progress: {
      ...progress,
      wallet: addCoins(progress.wallet, rewards),
      board: isBoardDone ? createQuestBoard(random, board) : board,
      shelf: DOLL_IDS.filter(id => collected.has(id)),
      completions,
      paidCollections: [
        ...progress.paidCollections,
        ...filled.map(({ id }) => id),
      ],
    },
    rewards,
  };
}

/** 모은 인형만 비운다. 동전, 퀘스트, 완성 횟수는 남는다. */
export function clearShelf(progress: Progress): Progress {
  return { ...progress, shelf: [] };
}

export function markQuestSeen(progress: Progress): Progress {
  return progress.board.isSeen
    ? progress
    : { ...progress, board: { ...progress.board, isSeen: true } };
}
