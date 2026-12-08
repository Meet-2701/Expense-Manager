"use client";

import { useActionState, useEffect, useState } from "react";
import { createEntry, type EntryFormState } from "@/app/entries/actions";

type Direction = "give" | "get";

type CategoryOption = { id: string; name: string };

// Button variants following shadcn/ui patterns adapted to our design tokens
const buttonVariants = {
  primary: "h-11 w-full rounded-[8px] bg-ink text-[14px] font-medium text-paper transition-colors hover:bg-ink/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-35 disabled:pointer-events-none",
  secondary: "h-10 rounded-[8px] border border-rule bg-surface px-4 text-[13px] font-medium text-ink transition-colors hover:bg-rule/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-35 disabled:pointer-events-none",
  ghost: "h-10 rounded-[8px] px-4 text-[13px] font-medium text-muted transition-colors hover:bg-rule/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-35 disabled:pointer-events-none",
};

export function EntryForm({
  categories,
  today,
}: {
  categories: CategoryOption[];
  today: string;
}) {
  const [state, formAction, pending] = useActionState<EntryFormState, FormData>(
    createEntry,
    null,
  );

  const [direction, setDirection] = useState<Direction>("give");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(
    categories[0]?.id ?? null,
  );
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today);
  const [saved, setSaved] = useState(false);
  const [savedAmount, setSavedAmount] = useState("");

  useEffect(() => {
    if (state?.ok) {
      setSaved(true);
      setSavedAmount(amount);
    }
  }, [state, amount]);

  // Keyboard shortcut: Enter on amount field moves to next field
  const handleAmountKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && amount && !e.shiftKey) {
      e.preventDefault();
      const nextFocus = document.querySelector(
        'input[name="note"], textarea[name="note"]',
      ) as HTMLElement;
      nextFocus?.focus();
    }
  };

  const numeric = Number(amount);
  const valid = Number.isFinite(numeric) && numeric > 0;
  const wantsCategory = direction === "give";

  if (saved) {
    return (
      <div className="py-8 text-center">
        <p className="text-[15px] font-medium">Entry saved</p>
        <p className="mt-1.5 text-[13px] text-muted">
          {direction === "give" ? "Out" : "In"} · ₹{savedAmount}
        </p>
        <button
          type="button"
          onClick={() => {
            setAmount("");
            setNote("");
            setSaved(false);
            setSavedAmount("");
          }}
          className={buttonVariants.secondary}
        >
          Add another
        </button>
      </div>
    );
  }

  return (
    <form action={formAction}>
      <input type="hidden" name="direction" value={direction} />
      <input type="hidden" name="categoryId" value={categoryId ?? ""} />

      <div
        role="group"
        aria-label="Direction"
        className="grid grid-cols-2 gap-1 rounded-full border border-rule bg-paper p-1"
      >
        <button
          type="button"
          aria-pressed={direction === "give"}
          onClick={() => setDirection("give")}
          className={`h-10 rounded-full text-[13px] font-medium transition-colors ${
            direction === "give"
              ? "bg-give text-paper"
              : "text-muted hover:text-ink"
          }`}
        >
          You gave
        </button>
        <button
          type="button"
          aria-pressed={direction === "get"}
          onClick={() => setDirection("get")}
          className={`h-10 rounded-full text-[13px] font-medium transition-colors ${
            direction === "get" ? "bg-get text-paper" : "text-muted hover:text-ink"
          }`}
        >
          You got
        </button>
      </div>

      <label className="mt-7 block">
        <span className="sr-only">Amount in rupees</span>
        <span className="flex items-baseline gap-2.5 border-b border-rule pb-3">
          <span aria-hidden className="text-[22px] font-medium text-muted">
            ₹
          </span>
          <input
            name="amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, ""))}
            onKeyDown={handleAmountKeyDown}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            className="min-w-0 flex-1 bg-transparent text-[48px] font-semibold leading-none tracking-[-0.03em] tabular-nums outline-none placeholder:text-rule"
          />
        </span>
      </label>

      <fieldset className="mt-5">
        <legend className="text-[12.5px] text-muted">
          {wantsCategory ? "Category" : "Category (optional)"}
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {categories.map((category) => {
            const selected = categoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategoryId(selected ? null : category.id)}
                className={`h-8 rounded-full border px-3 text-[12.5px] font-medium transition-colors ${
                  selected
                    ? "border-ink bg-ink text-paper"
                    : "border-rule text-muted hover:border-ink/30 hover:text-ink"
                }`}
              >
                {category.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="mt-5 block">
        <span className="text-[12.5px] text-muted">Note (optional)</span>
        <textarea
          name="note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
          maxLength={500}
          placeholder="What was it for?"
          className="mt-1.5 w-full resize-none rounded-[8px] border border-rule bg-paper px-3 py-2 text-[14px] leading-relaxed outline-none placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>

      <label className="mt-4 block">
        <span className="text-[12.5px] text-muted">Date</span>
        <input
          name="date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="mt-1.5 h-10 w-full rounded-[8px] border border-rule bg-surface px-3 text-[14px] tabular-nums outline-none placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>

      {state && "error" in state && state.error ? (
        <p role="alert" className="mt-4 text-[13px] text-give">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || !valid || (wantsCategory && !categoryId)}
        className={buttonVariants.primary}
      >
        {pending ? "Saving…" : "Save entry"}
      </button>
    </form>
  );
}
