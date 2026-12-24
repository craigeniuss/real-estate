export const FALLBACK_PURCHASE_PRICE = 339_900;
export const DEFAULT_DOWN_PAYMENT_PERCENT = 20;
export const DEFAULT_INTEREST_RATE = 6.75;
export const DEFAULT_HOA_FEE = 239;
export const LOAN_TERM_YEARS = 30;

const ANNUAL_TAX_RATE = 0.006;
const ANNUAL_INSURANCE_RATE = 0.0035;

export function listingPurchasePrice(price: number | null | undefined) {
  return price != null && Number.isFinite(price) && price > 0 ? price : FALLBACK_PURCHASE_PRICE;
}

export function listingHoaFee(hoaFee: number | null | undefined) {
  return hoaFee != null && Number.isFinite(hoaFee) ? hoaFee : DEFAULT_HOA_FEE;
}

export function estimatedMonthlyTaxes(price: number) {
  if (!Number.isFinite(price) || price <= 0) return 0;
  return Math.round((price * ANNUAL_TAX_RATE) / 12);
}

export function estimatedMonthlyInsurance(price: number) {
  if (!Number.isFinite(price) || price <= 0) return 0;
  return Math.round((price * ANNUAL_INSURANCE_RATE) / 12);
}

export function monthlyPrincipalAndInterest(
  principal: number,
  annualRatePercent: number,
  years = LOAN_TERM_YEARS,
) {
  if (!Number.isFinite(principal) || principal <= 0) return 0;
  const payments = years * 12;
  if (!Number.isFinite(annualRatePercent) || annualRatePercent <= 0) {
    return principal / payments;
  }
  const monthlyRate = annualRatePercent / 100 / 12;
  const factor = (1 + monthlyRate) ** payments;
  return (principal * monthlyRate * factor) / (factor - 1);
}

export type MonthlyPaymentEstimate = {
  principalAndInterest: number;
  taxes: number;
  insurance: number;
  hoa: number;
  total: number;
  loanAmount: number;
  downPayment: number;
};

export function estimateMonthlyPayment({
  price,
  downPaymentPercent,
  annualRatePercent,
  monthlyTaxes,
  monthlyInsurance,
  monthlyHoa,
}: {
  price: number;
  downPaymentPercent: number;
  annualRatePercent: number;
  monthlyTaxes: number;
  monthlyInsurance: number;
  monthlyHoa: number;
}): MonthlyPaymentEstimate {
  const safePrice = Number.isFinite(price) && price > 0 ? price : 0;
  const safeDown = Number.isFinite(downPaymentPercent)
    ? Math.min(100, Math.max(0, downPaymentPercent))
    : DEFAULT_DOWN_PAYMENT_PERCENT;
  const downPayment = safePrice * (safeDown / 100);
  const loanAmount = Math.max(0, safePrice - downPayment);
  const principalAndInterest = monthlyPrincipalAndInterest(loanAmount, annualRatePercent);
  const taxes = Number.isFinite(monthlyTaxes) && monthlyTaxes > 0 ? monthlyTaxes : 0;
  const insurance = Number.isFinite(monthlyInsurance) && monthlyInsurance > 0 ? monthlyInsurance : 0;
  const hoa = Number.isFinite(monthlyHoa) && monthlyHoa > 0 ? monthlyHoa : 0;

  return {
    principalAndInterest,
    taxes,
    insurance,
    hoa,
    total: principalAndInterest + taxes + insurance + hoa,
    loanAmount,
    downPayment,
  };
}
