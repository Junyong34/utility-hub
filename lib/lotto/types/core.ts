export interface LottoRoundResult {
  round: number;
  numbers: number[];
  bonus: number;
  drawDate: string;
  drawYear: string;
  source: '동행복권';
}
