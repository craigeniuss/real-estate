"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_DOWN_PAYMENT_PERCENT,
  DEFAULT_INTEREST_RATE,
  estimateMonthlyPayment,
  estimatedMonthlyInsurance,
  estimatedMonthlyTaxes,
  listingHoaFee,
  listingPurchasePrice,
} from "@/lib/mortgage-estimate";

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

function formatAmount(value: number) {
  if (!Number.isFinite(value)) return "";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

function parseAmount(value: string) {
  const parsed = Number(value.replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-neutral-800">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs leading-5 text-neutral-500">{hint}</p> : null}
    </div>
  );
}

function MoneyInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-neutral-500">
        $
      </span>
      <input
        id={id}
        className="h-12 w-full rounded-md border border-neutral-300 bg-white py-2 pr-3 pl-7 text-base text-black outline-none focus:border-black"
        inputMode="decimal"
        value={formatAmount(value)}
        onChange={(event) => onChange(parseAmount(event.target.value))}
      />
    </div>
  );
}

export function PublicPaymentEstimator({
  price,
  hoaFee,
}: {
  price: number | null;
  hoaFee: number | null;
}) {
  const initialPrice = listingPurchasePrice(price);
  const [purchasePrice, setPurchasePrice] = useState(initialPrice);
  const [downPaymentPercent, setDownPaymentPercent] = useState(DEFAULT_DOWN_PAYMENT_PERCENT);
  const [interestRate, setInterestRate] = useState(String(DEFAULT_INTEREST_RATE));
  const [monthlyTaxes, setMonthlyTaxes] = useState(estimatedMonthlyTaxes(initialPrice));
  const [monthlyInsurance, setMonthlyInsurance] = useState(estimatedMonthlyInsurance(initialPrice));
  const [monthlyHoa, setMonthlyHoa] = useState(listingHoaFee(hoaFee));
  const [taxesEdited, setTaxesEdited] = useState(false);
  const [insuranceEdited, setInsuranceEdited] = useState(false);

  const rateValue = parseAmount(interestRate);
  const estimate = useMemo(
    () =>
      estimateMonthlyPayment({
        price: purchasePrice,
        downPaymentPercent,
        annualRatePercent: rateValue,
        monthlyTaxes,
        monthlyInsurance,
        monthlyHoa,
      }),
    [purchasePrice, downPaymentPercent, rateValue, monthlyTaxes, monthlyInsurance, monthlyHoa],
  );

  function updatePrice(nextPrice: number) {
    setPurchasePrice(nextPrice);
    if (!taxesEdited) setMonthlyTaxes(estimatedMonthlyTaxes(nextPrice));
    if (!insuranceEdited) setMonthlyInsurance(estimatedMonthlyInsurance(nextPrice));
  }

  return (
    <section
      id="payment"
      aria-labelledby="payment-heading"
      className="mx-auto w-full max-w-3xl scroll-mt-20 scroll-mb-28 rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm md:scroll-mb-0 md:p-8"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
        Payment estimator
      </p>
      <h2 id="payment-heading" className="mt-2 text-3xl font-black tracking-tight !text-black md:text-4xl">
        Estimate your monthly payment
      </h2>
      <p className="mt-2 text-sm leading-6 text-neutral-600">
        Adjust the numbers to see a rough 30-year fixed payment for this home.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Field
          id="purchase-price"
          label="Purchase price"
          hint={price != null && price > 0 ? "Prefilled from the listing price." : "This listing has no saved price."}
        >
          <MoneyInput id="purchase-price" value={purchasePrice} onChange={updatePrice} />
        </Field>

        <Field id="interest-rate" label="Interest rate" hint="Default 6.75%.">
          <div className="relative">
            <input
              id="interest-rate"
              className="h-12 w-full rounded-md border border-neutral-300 bg-white py-2 pr-10 pl-3 text-base text-black outline-none focus:border-black"
              inputMode="decimal"
              value={interestRate}
              onChange={(event) => setInterestRate(event.target.value.replace(/[^0-9.]/g, ""))}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-semibold text-neutral-500">
              %
            </span>
          </div>
        </Field>

        <div className="grid gap-1.5 md:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="down-payment" className="text-sm font-semibold text-neutral-800">
              Down payment
            </label>
            <p className="text-sm font-semibold text-black">
              {downPaymentPercent}% · {money(estimate.downPayment)}
            </p>
          </div>
          <input
            id="down-payment"
            type="range"
            min={0}
            max={100}
            step={1}
            value={downPaymentPercent}
            onChange={(event) => setDownPaymentPercent(Number(event.target.value))}
            className="h-11 w-full accent-primary"
          />
          <p className="text-xs leading-5 text-neutral-500">Default 20%.</p>
        </div>

        <Field id="property-taxes" label="Estimated property taxes" hint="Monthly estimate. You can edit this.">
          <MoneyInput
            id="property-taxes"
            value={monthlyTaxes}
            onChange={(value) => {
              setTaxesEdited(true);
              setMonthlyTaxes(value);
            }}
          />
        </Field>

        <Field
          id="hoa-fee"
          label="HOA fee"
          hint={hoaFee != null ? "Prefilled from the listing HOA fee." : "Default $239 when the listing has no HOA fee."}
        >
          <MoneyInput id="hoa-fee" value={monthlyHoa} onChange={setMonthlyHoa} />
        </Field>

        <Field id="insurance" label="Rough insurance estimate" hint="Monthly estimate. You can edit this.">
          <MoneyInput
            id="insurance"
            value={monthlyInsurance}
            onChange={(value) => {
              setInsuranceEdited(true);
              setMonthlyInsurance(value);
            }}
          />
        </Field>
      </div>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white px-5 py-5 text-neutral-800" aria-live="polite">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">
          Estimated monthly payment
        </p>
        <p data-payment-total className="mt-2 text-4xl font-semibold tracking-tight text-black md:text-5xl">
          {money(estimate.total)}
        </p>
        <dl className="mt-4 grid gap-2 text-sm text-neutral-600 sm:grid-cols-2">
          <div className="flex justify-between gap-3 sm:block">
            <dt>Principal & interest</dt>
            <dd className="font-semibold text-neutral-900">{money(estimate.principalAndInterest)}</dd>
          </div>
          <div className="flex justify-between gap-3 sm:block">
            <dt>Property taxes</dt>
            <dd className="font-semibold text-neutral-900">{money(estimate.taxes)}</dd>
          </div>
          <div className="flex justify-between gap-3 sm:block">
            <dt>Insurance</dt>
            <dd className="font-semibold text-neutral-900">{money(estimate.insurance)}</dd>
          </div>
          <div className="flex justify-between gap-3 sm:block">
            <dt>HOA</dt>
            <dd className="font-semibold text-neutral-900">{money(estimate.hoa)}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-4 text-xs leading-5 text-neutral-500">
        This is an estimate only, not a loan offer. It assumes a 30-year fixed mortgage and does not
        include closing costs, PMI, or other fees. Confirm taxes, insurance, HOA, and financing with
        a lender before you buy.
      </p>
    </section>
  );
}
