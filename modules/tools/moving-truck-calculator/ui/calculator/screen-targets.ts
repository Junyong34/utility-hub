/**
 * 버튼을 눌렀을 때 초점을 옮기거나, 화면에 보였는지 세는 곳의 이름표.
 * 붙이는 쪽과 찾는 쪽이 같은 이름을 쓰도록 여기에서만 정한다.
 */
export type FocusTarget =
  | 'search'
  | 'box-picker'
  | 'items'
  | 'boxes'
  | 'unmeasured'
  | 'recommendation'
  | 'shown-combination'
  | 'reduce';

/** 결과를 실제로 봤는지 세는 영역. */
export type ViewedArea = 'result' | 'comparison';

export const focusTarget = (name: FocusTarget) => ({ 'data-focus': name });
export const selectFocusTarget = (name: FocusTarget) =>
  `[data-focus="${name}"]`;

export const viewedArea = (name: ViewedArea) => ({ 'data-viewed-area': name });
export const selectViewedArea = (name: ViewedArea) =>
  `[data-viewed-area="${name}"]`;

/** 짐 카드. 크기를 정하고 나면 누르던 카드로 돌아온다. */
export const assetTarget = (key: string) => ({ 'data-asset': key });
export const selectAsset = (key: string) => `[data-asset="${CSS.escape(key)}"]`;
export const FIRST_ASSET = '[data-asset]';

export const editRowTarget = (rowId: string) => ({ 'data-edit-row': rowId });
export const selectEditRow = (rowId: string) =>
  `[data-edit-row="${CSS.escape(rowId)}"]`;

export const unmeasuredRowTarget = (id: string) => ({
  'data-unmeasured-row': id,
});
export const selectUnmeasuredRow = (id: string) =>
  `[data-unmeasured-row="${CSS.escape(id)}"]`;
