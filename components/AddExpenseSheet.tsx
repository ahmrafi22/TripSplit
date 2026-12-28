'use client';

import { useState, useEffect, useId, useRef, type CSSProperties, type FormEvent, type PointerEvent } from 'react';
import { Member, ExpenseForm, CategoryKey, Expense } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { money } from '@/lib/helpers';
import { newForm } from '@/lib/data';
import { FiX, FiLoader } from 'react-icons/fi';
import AmountSlider from './AmountSlider';
import Avatar from './Avatar';
import CategoryIcon from './CategoryIcon';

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

  // The sheet can be pulled down to close it, as its handle suggests
  const dragStart = useRef(0);
  const [drag, setDrag] = useState<number | null>(null);
  const dragProps = {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || (e.target as Element).closest('button')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStart.current = e.clientY;
      setDrag(0);
    },
    onPointerMove: (e: PointerEvent) => {
      if (drag !== null) setDrag(Math.max(0, e.clientY - dragStart.current));
    },
    onPointerUp: () => {
      if (drag !== null && drag > 90) onClose();
      setDrag(null);
    },
    onPointerCancel: () => setDrag(null),
  };

  const suggestions = SUGGESTIONS[form.category] || SUGGESTIONS.food;

  function updateForm(patch: Partial<ExpenseForm>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  function togglePayer(id: string) {
    const current = form.payerIds;
    if (current.includes(id)) {
      if (current.length > 1) {
        updateForm({ payerIds: current.filter((x) => x !== id) });
      }
    } else {
      updateForm({ payerIds: [...current, id] });
    }
  }

  function toggleSplit(id: string) {
    const current = form.splitIds;
    if (current.includes(id)) {
      if (current.length > 1) {
        updateForm({ splitIds: current.filter((x) => x !== id) });
      }
    } else {
      updateForm({ splitIds: [...current, id] });
    }
  }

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
            <div className="sheet-title">{heading}</div>
            <button type="button" className="close-x" onClick={onClose} aria-label="Close">
              <FiX size={18} strokeWidth={2.5} />
            </button>
          </div>

          <div className="sheet-body">
            <div className="field">
              <label className="field-label" htmlFor={`${ids}-amount`}>Amount</label>
              <div className="amount-input-wrap amount-input-wrap--big">
                <span className="cur">৳</span>
                <input
                  ref={amountRef}
                  id={`${ids}-amount`}
                  type="number"
                  step="any"
                  placeholder="0"
                  value={form.amount}
                  onChange={(e) => updateForm({ amount: e.target.value })}
                  onWheel={(e) => e.currentTarget.blur()} // scrolling must not change the amount
                  inputMode="decimal"
                  autoComplete="off"
                />
              </div>
              <AmountSlider
                amount={total}
                onChange={(amount) => updateForm({ amount: amount === 0 ? '' : String(amount) })}
              />
            </div>

            <div className="field">
              <div className="field-label" id={`${ids}-category`}>Category</div>
              <div className="cat-grid" role="group" aria-labelledby={`${ids}-category`}>
                {(Object.entries(CATEGORIES) as [CategoryKey, typeof CATEGORIES[CategoryKey]][]).map(([key, c]) => {
                  const active = form.category === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`cat-chip ${active ? 'active' : ''}`}
                      style={active ? { background: c.bg, color: 'var(--ink)', boxShadow: `inset 0 0 0 2px ${c.color}` } : undefined}
                      aria-pressed={active}
                      onClick={() => updateForm({ category: key })}
                    >
                      <span style={{ color: c.color }}><CategoryIcon category={key} size={20} /></span>
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor={`${ids}-title`}>
                <span>What was it for? <span className="optional">optional</span></span>
              </label>
              <input
                id={`${ids}-title`}
                type="text"
                placeholder={suggestions[0]}
                value={form.title}
                onChange={(e) => updateForm({ title: e.target.value })}
                autoComplete="off"
                enterKeyHint="done"
              />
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
              <div className="people-grid" role="group" aria-labelledby={`${ids}-payers`}>
                {members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`person-chip ${form.payerIds.includes(m.id) ? 'active' : ''}`}
                    aria-pressed={form.payerIds.includes(m.id)}
                    onClick={() => togglePayer(m.id)}
                  >
                    <Avatar member={m} size={28} />
                    <span>{m.name}</span>
                  </button>
                ))}
              </div>
              {multiPayer && (
                <>
                  <div className="payer-amounts">
                    {form.payerIds.map((id) => {
                      const m = members.find((mb) => mb.id === id);
                      if (!m) return null;
                      return (
                        <label key={id} className="payer-row">
                          <Avatar member={m} size={32} />
                          <span className="payer-name">{m.name}</span>
                          <span className="amount-input-wrap">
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
                              inputMode="decimal"
                              autoComplete="off"
                            />
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <div className={`split-note${left < 0 ? ' is-off' : ''}`} role="status">
                    {total === 0 || assigned === 0
                      ? 'Make sure amounts add up to the total.'
                      : left > 0
                        ? <><b>{money(left)}</b> left to assign</>
                        : left < 0
                          ? <><b>{money(-left)}</b> more than the total</>
                          : 'Adds up to the total.'}
                  </div>
                </>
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
              <div className="people-grid" role="group" aria-labelledby={`${ids}-split`}>
                {members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`person-chip ${form.splitIds.includes(m.id) ? 'active' : ''}`}
                    aria-pressed={form.splitIds.includes(m.id)}
                    onClick={() => toggleSplit(m.id)}
                  >
                    <Avatar member={m} size={28} />
                    <span>{m.name}</span>
                  </button>
                ))}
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
                <FiLoader size={16} className="spin" />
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
