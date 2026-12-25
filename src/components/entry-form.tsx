"use client";

import { useActionState, useState } from "react";
import {
  createEntry,
  updateEntry,
  type EntryFormState,
} from "@/app/entries/actions";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import type { EntryRow } from "@/lib/ledger";

type Direction = "give" | "get";

type Option = { id: string; name: string };

function formatPaiseForInput(paise: number): string {
  if (paise % 100 === 0) return String(paise / 100);
  return (paise / 100).toFixed(2).replace(/0$/, "");
}

export function EntryForm({
  categories,
  groups,
  today,
  initialEntry = null,
  defaultGroupId = null,
}: {
  categories: Option[];
  groups: Option[];
  today: string;
  initialEntry?: EntryRow | null;
  defaultGroupId?: string | null;
}) {
  const isEditing = initialEntry !== null;
  const action = initialEntry
    ? updateEntry.bind(null, initialEntry.id)
    : createEntry;

  const [state, formAction, pending] = useActionState<EntryFormState, FormData>(
    action,
    null,
  );

  const [direction, setDirection] = useState<Direction>(
    initialEntry?.direction ?? "give",
  );
  const [amount, setAmount] = useState(
    initialEntry ? formatPaiseForInput(initialEntry.amountPaise) : "",
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    initialEntry ? initialEntry.categoryId : (categories[0]?.id ?? null),
  );
  const [note, setNote] = useState(initialEntry?.note ?? "");
  const [date, setDate] = useState(initialEntry?.date ?? today);
  const [groupId, setGroupId] = useState<string | null>(
    initialEntry ? initialEntry.groupId : defaultGroupId,
  );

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

  // Enter in the note field must not implicitly submit the form (a bare
  // text input inside <form> submits on Enter once Save is enabled, saving
  // with the still-default today date). Move focus to the date trigger.
  const handleNoteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      document.getElementById("entry-date")?.focus();
    }
  };

  const numeric = Number(amount);
  const valid = Number.isFinite(numeric) && numeric > 0;
  const wantsCategory = direction === "give";

  return (
    <form action={formAction}>
      <input type="hidden" name="direction" value={direction} />
      <input type="hidden" name="categoryId" value={categoryId ?? ""} />
      <input type="hidden" name="groupId" value={groupId ?? ""} />

      <div
        role="group"
        aria-label="Direction"
        className="glass-input grid grid-cols-2 gap-1 rounded-full p-1"
      >
        <button
          type="button"
          aria-pressed={direction === "give"}
          onClick={() => setDirection("give")}
          className={`h-9 rounded-full text-[13px] font-medium transition-all ${
            direction === "give"
              ? "bg-give text-paper gloss-btn"
              : "text-muted hover:text-ink"
          }`}
        >
          You gave
        </button>
        <button
          type="button"
          aria-pressed={direction === "get"}
          onClick={() => setDirection("get")}
          className={`h-9 rounded-full text-[13px] font-medium transition-all ${
            direction === "get"
              ? "bg-get text-paper gloss-btn"
              : "text-muted hover:text-ink"
          }`}
        >
          You got
        </button>
      </div>

      <label className="mt-4 block">
        <span className="sr-only">Amount in rupees</span>
        <span className="flex items-baseline gap-2 border-b border-rule/80 pb-2.5">
          <span aria-hidden className="text-[20px] font-medium text-muted">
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
            className="min-w-0 flex-1 bg-transparent text-[40px] font-semibold leading-none tracking-[-0.03em] tabular-nums outline-none placeholder:text-rule"
          />
        </span>
      </label>

      <fieldset className="mt-3.5">
        <legend className="text-[12px] text-muted">
          {wantsCategory ? "Category" : "Category (optional)"}
        </legend>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {categories.map((category) => {
            const selected = categoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategoryId(selected ? null : category.id)}
                className={`h-8 rounded-full px-3 text-[12.5px] font-medium transition-all ${
                  selected
                    ? "bg-ink text-paper gloss-btn"
                    : "glass-input text-muted hover:text-ink"
                }`}
              >
                {category.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="mt-3.5 block">
        <span className="text-[12px] text-muted">Note (optional)</span>
        <input
          name="note"
          type="text"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          onKeyDown={handleNoteKeyDown}
          maxLength={500}
          placeholder="What was it for?"
          className="glass-input mt-1 h-10 w-full rounded-xl px-3 text-[14px] outline-none placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </label>

      <div className="mt-3">
        <span className="mb-1 block text-[12px] text-muted">Date</span>
        <DatePicker
          name="date"
          triggerId="entry-date"
          value={date}
          onChange={setDate}
          today={today}
        />
      </div>

      {groups.length > 0 ? (
        <fieldset className="mt-3.5">
          <legend className="text-[12px] text-muted">Ledger</legend>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={groupId === null}
              onClick={() => setGroupId(null)}
              className={`h-8 rounded-full px-3 text-[12.5px] font-medium transition-all ${
                groupId === null
                  ? "bg-ink text-paper gloss-btn"
                  : "glass-input text-muted hover:text-ink"
              }`}
            >
              Monthly
            </button>
            {groups.map((group) => {
              const selected = groupId === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setGroupId(group.id)}
                  className={`h-8 rounded-full px-3 text-[12.5px] font-medium transition-all ${
                    selected
                      ? "bg-ink text-paper gloss-btn"
                      : "glass-input text-muted hover:text-ink"
                  }`}
                >
                  {group.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {state && "error" in state && state.error ? (
        <p role="alert" className="mt-3 text-[13px] text-give">
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        disabled={pending || !valid || (wantsCategory && !categoryId)}
        className="mt-4 w-full"
      >
        {pending ? "Saving…" : isEditing ? "Save changes" : "Save entry"}
      </Button>
    </form>
  );
}
