export interface ProgressiveTaxBracket {
  from: number;
  rate: number;
}

/** Pass ascending brackets starting at zero. Each rate is a fraction (0.1 = 10%). */
export function calculateProgressiveTax(
  taxableAmount: number,
  brackets: readonly ProgressiveTaxBracket[]
): number {
  let tax = 0;

  for (const [index, bracket] of brackets.entries()) {
    if (taxableAmount <= bracket.from) break;

    const upperBound = brackets[index + 1]?.from ?? taxableAmount;
    tax += (Math.min(taxableAmount, upperBound) - bracket.from) * bracket.rate;
  }

  return tax;
}
