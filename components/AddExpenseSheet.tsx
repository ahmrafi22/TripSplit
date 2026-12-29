'use client';

import { useState, useCallback, useEffect, useId, useRef, type CSSProperties, type FormEvent, type PointerEvent } from 'react';
import { Member, ExpenseForm, CategoryKey, Expense } from '@/lib/types';
import { money } from '@/lib/helpers';
import { newForm } from '@/lib/data';
import { FiX, FiLoader } from 'react-icons/fi';
import AmountField from './AmountField';
import CategoryPicker from './CategoryPicker';
import PeoplePicker from './PeoplePicker';

const SUGGESTIONS: Record<CategoryKey, string[]> = {
  food: [
    'Breakfast at the cafe',
    'Lunch by the beach',
    'Dinner at a local restaurant',
    'Street food snacks',
  ],
  transport: [
    'CNG ride to the falls',
    'Bus tickets for the group',
    'Shared Uber to the spot',
    'Ferry crossing',
  ],
  hotel: [
    'Hotel room for two nights',
    'Resort booking deposit',
    'Airbnb for the weekend',
    'Hostel beds for the group',
  ],
  shopping: [
    'Souvenirs from the market',
    'Handicraft gifts',
    'Local spices & tea',
    'T-shirt from the gift shop',
  ],
  fun: [
    'Boat ride on the river',
    'Entry tickets to the park',
    'Guide for the day hike',
    'Camera rental for photos',
  ],
};

interface AddExpenseSheetProps {
  open: boolean;
  members: Member[];
  onClose: () => void;
  onSubmit: (expense: Expense) => Promise<void>;
  editingExpense?: Expense | null;
  userId?: string;
}

function formFromExpense(e: Expense, members: Member[]): ExpenseForm {
  // Someone who left the trip can't be shown here, so they must not be kept unseen either
  const isMember = (id: string) => members.some((m) => m.id === id);
  const payerAmounts: Record<string, string> = {};
  e.payers.forEach((p) => { payerAmounts[p.id] = String(p.amount); });
  return {
    title: e.title,
    amount: String(e.amount),
    category: e.category,
    payerIds: e.payers.map((p) => p.id).filter(isMember),
    payerAmounts,
    splitIds: e.split.filter(isMember),
  };
}

/** Adds or removes someone, but never the last one */
function toggled(ids: string[], id: string): string[] {
  if (!ids.includes(id)) return [...ids, id];
  return ids.length > 1 ? ids.filter((x) => x !== id) : ids;
}

export default function AddExpenseSheet({
  open,
  members,
  onClose,
  onSubmit,
  editingExpense,
  userId,
}: AddExpenseSheetProps) {
  const [form, setForm] = useState<ExpenseForm>(() => newForm(members));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const ids = useId();

  // Reset only when the sheet opens or switches expense. Realtime updates replace
  // `members` while the user is typing and must not wipe the form.
  const formKey = open ? editingExpense?.id ?? 'new' : null;
  const [lastKey, setLastKey] = useState<string | null>(null);
  if (formKey !== lastKey) {
    setLastKey(formKey);
    if (formKey) {
      setForm(editingExpense ? formFromExpense(editingExpense, members) : newForm(members, userId));
      setError('');
    }
  }

  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    // With a keyboard, start typing right away. On a phone that would cover half the form.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      amountRef.current?.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  // The sheet can be pulled down to close it, slowly past a point or with a quick flick
  const pull = useRef({ start: 0, last: 0, time: 0, speed: 0 });
  const [drag, setDrag] = useState<number | null>(null);
  const dragProps = {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || (e.target as Element).closest('button')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pull.current = { start: e.clientY, last: e.clientY, time: e.timeStamp, speed: 0 };
      setDrag(0);
    },
    onPointerMove: (e: PointerEvent) => {
      if (drag === null) return;
      const { start, last, time } = pull.current;
      const speed = (e.clientY - last) / Math.max(1, e.timeStamp - time); // pixels per millisecond
      pull.current = { start, last: e.clientY, time: e.timeStamp, speed };
      setDrag(Math.max(0, e.clientY - start));
    },
    onPointerUp: (e: PointerEvent) => {
      if (drag === null) return;
      const distance = e.clientY - pull.current.start;
      if (distance > 110 || (distance > 30 && pull.current.speed > 0.5)) onClose();
      setDrag(null);
    },
    onPointerCancel: () => setDrag(null),
  };

  const suggestions = SUGGESTIONS[form.category] || SUGGESTIONS.food;

  function updateForm(patch: Partial<ExpenseForm>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  const selectCategory = useCallback((category: CategoryKey) => {
    setForm((f) => ({ ...f, category }));
  }, []);

  // Stable, so the faces are not drawn again for every step of the slider
  const togglePayer = useCallback((id: string) => {
    setForm((f) => ({ ...f, payerIds: toggled(f.payerIds, id) }));
  }, []);
  const toggleSplit = useCallback((id: string) => {
    setForm((f) => ({ ...f, splitIds: toggled(f.splitIds, id) }));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const total = parseFloat(form.amount);
    const title = form.title.trim() || suggestions[Math.floor(Math.random() * suggestions.length)];
    if (!Number.isFinite(total) || total <= 0) {
      setError('Enter a valid amount.');
      return;
    }
    if (form.payerIds.length === 0) {
      setError('Select who paid.');
      return;
    }
    if (form.splitIds.length === 0) {
      setError('Select who this should be split between.');
      return;
    }

    let payers;
    if (form.payerIds.length === 1) {
      payers = [{ id: form.payerIds[0], amount: total }];
    } else {
      payers = form.payerIds.map((id) => ({
        id,
        amount: parseFloat(form.payerAmounts[id]) || 0,
      }));
      if (payers.some((p) => p.amount < 0)) {
        setError('Payer amounts cannot be negative.');
        return;
      }
      const sum = payers.reduce((s, p) => s + p.amount, 0);
      if (Math.abs(sum - total) > 0.5) {
        setError(
          `Payer amounts (${money(sum)}) must add up to the total (${money(total)}).`
        );
        return;
      }
    }

    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        id: editingExpense ? editingExpense.id : 'e' + Date.now(),
        title,
        category: form.category,
        amount: total,
        ts: editingExpense ? editingExpense.ts : Date.now(),
        created_by: editingExpense?.created_by,
        payers,
        split: form.splitIds,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const multiPayer = form.payerIds.length > 1;
  const total = parseFloat(form.amount) || 0;
  const assigned = form.payerIds.reduce((sum, id) => sum + (parseFloat(form.payerAmounts[id]) || 0), 0);
  const left = Math.round(total - assigned);
  const splitCount = form.splitIds.length;
  const heading = editingExpense ? 'Edit Expense' : 'Add Expense';

  return (
    <div
      className={`sheet-backdrop ${open ? 'open' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`sheet${drag !== null ? ' is-dragged' : ''}`}
        style={drag !== null ? { '--drag': `${drag}px` } as CSSProperties : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={heading}
      >
        <form className="sheet-form" onSubmit={handleSubmit} noValidate>
          <div className="sheet-head" {...dragProps}>
            <div className="sheet-handle" />
            <h2 className="sheet-title">{heading}</h2>
            <button type="button" className="close-x" onClick={onClose} aria-label="Close">
              <span><FiX size={16} strokeWidth={3} /></span>
            </button>
          </div>

          <div className="sheet-body">
            <AmountField
              id={`${ids}-amount`}
              inputRef={amountRef}
              value={form.amount}
              onChange={(amount) => updateForm({ amount })}
            />

            <CategoryPicker selected={form.category} onSelect={selectCategory} />

            <div className="field">
              <label className="field-label" htmlFor={`${ids}-title`}>What was it for?</label>
              <div className="cell">
                <input
                  id={`${ids}-title`}
                  type="text"
                  placeholder={`${suggestions[0]} (optional)`}
                  value={form.title}
                  onChange={(e) => updateForm({ title: e.target.value })}
                  autoComplete="off"
                  enterKeyHint="done"
                />
              </div>
              {!form.title && (
                <div className="suggestions">
                  {suggestions.map((s) => (
                    <button key={s} type="button" className="suggestion-chip" onClick={() => updateForm({ title: s })}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="field">
              <div className="field-label" id={`${ids}-payers`}>Who paid?</div>
              <div className="cell">
                <PeoplePicker
                  members={members}
                  selected={form.payerIds}
                  onToggle={togglePayer}
                  labelledBy={`${ids}-payers`}
                />
                {multiPayer && form.payerIds.map((id) => {
                  const m = members.find((mb) => mb.id === id);
                  if (!m) return null;
                  return (
                    <label key={id} className="payer-row">
                      <span className="payer-name">{m.name}</span>
                      <span className="cur">৳</span>
                      <input
                        type="number"
                        step="any"
                        placeholder="0"
                        value={form.payerAmounts[id] || ''}
                        onChange={(e) => updateForm({
                          payerAmounts: { ...form.payerAmounts, [id]: e.target.value },
                        })}
                        onWheel={(e) => e.currentTarget.blur()}
                        // As wide as the number, so the ৳ stays next to it
                        style={{ width: `${Math.max(1, (form.payerAmounts[id] || '').length) + 0.2}ch` }}
                        inputMode="decimal"
                        autoComplete="off"
                      />
                    </label>
                  );
                })}
              </div>
              {multiPayer && (
                <div className={`split-note${left < 0 ? ' is-off' : ''}`} role="status">
                  {total === 0 || assigned === 0
                    ? 'Make sure amounts add up to the total.'
                    : left > 0
                      ? <><b>{money(left)}</b> left to assign</>
                      : left < 0
                        ? <><b>{money(-left)}</b> more than the total</>
                        : 'Adds up to the total.'}
                </div>
              )}
            </div>

            <div className="field">
              <div className="field-label">
                <span id={`${ids}-split`}>Split between</span>
                {splitCount < members.length && (
                  <button type="button" onClick={() => updateForm({ splitIds: members.map((m) => m.id) })}>
                    Everyone
                  </button>
                )}
              </div>
              <div className="cell">
                <PeoplePicker
                  members={members}
                  selected={form.splitIds}
                  onToggle={toggleSplit}
                  labelledBy={`${ids}-split`}
                />
              </div>
              <div className="split-note">
                {total > 0 && splitCount > 1
                  ? <><b>{money(total / splitCount)}</b> each for {splitCount} people</>
                  : 'Cost divided equally among selected.'}
              </div>
            </div>
          </div>

          <div className="sheet-foot">
            {error && <div className="error-msg" role="alert">{error}</div>}
            <button type="submit" className="btn btn--wide submit-btn" disabled={submitting}>
              {submitting ? (
                <FiLoader size={18} className="spin" />
              ) : (
                editingExpense ? 'Save Changes' : 'Add Expense'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
