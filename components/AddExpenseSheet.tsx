'use client';

import { useState, useEffect, useMemo } from 'react';
import { Member, ExpenseForm, CategoryKey, Expense } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { money } from '@/lib/helpers';
import { newForm } from '@/lib/data';
import { FiX, FiLoader } from 'react-icons/fi';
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const suggestions = useMemo(() => {
    return SUGGESTIONS[form.category] || SUGGESTIONS.food;
  }, [form.category]);

  function updateForm(patch: Partial<ExpenseForm>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  function pickSuggestion(s: string) {
    updateForm({ title: s });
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

  async function handleSubmit() {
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

  return (
    <div
      className={`sheet-backdrop ${open ? 'open' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet" role="dialog" aria-modal="true" aria-label={editingExpense ? 'Edit Expense' : 'Add Expense'}>
        <div className="sheet-handle" />
        <button className="close-x" onClick={onClose} aria-label="Close">
          <FiX size={18} color="#12302D" strokeWidth={2.5} />
        </button>
        <div className="sheet-title">{editingExpense ? 'Edit Expense' : 'Add Expense'}</div>

        <div className="field">
          <label>What was it for? <span className="optional">optional</span></label>
          <input
            type="text"
            placeholder={suggestions[0]}
            value={form.title}
            onChange={(e) => updateForm({ title: e.target.value })}
          />
          {!form.title && (
            <div className="suggestions">
              {suggestions.map((s) => (
                <button key={s} className="suggestion-chip" onClick={() => pickSuggestion(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="field">
          <label>Amount</label>
          <div className="amount-input-wrap">
            <span className="cur">৳</span>
            <input
              type="number"
              placeholder="0"
              value={form.amount}
              onChange={(e) => updateForm({ amount: e.target.value })}
              inputMode="decimal"
            />
          </div>
        </div>

        <div className="field">
          <label>Category</label>
          <div className="cat-grid">
            {(Object.entries(CATEGORIES) as [CategoryKey, typeof CATEGORIES[CategoryKey]][]).map(
              ([key, c]) => (
                <button
                  key={key}
                  className={`cat-chip ${form.category === key ? 'active' : ''}`}
                  style={
                    form.category === key
                      ? { background: c.color, borderColor: 'transparent', color: '#fff' }
                      : undefined
                  }
                  onClick={() => updateForm({ category: key })}
                >
                  <CategoryIcon category={key} size={14} />
                  {c.label}
                </button>
              )
            )}
          </div>
        </div>

        <div className="field">
          <label>Who paid?</label>
          <div className="people-grid">
            {members.map((m) => (
              <button
                key={m.id}
                className={`person-chip ${form.payerIds.includes(m.id) ? 'active' : ''}`}
                aria-pressed={form.payerIds.includes(m.id)}
                onClick={() => togglePayer(m.id)}
              >
                <Avatar member={m} size={24} />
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
                    <div key={id} className="payer-row">
                      <Avatar member={m} size={28} />
                      <span>{m.name}</span>
                      <div className="amount-input-wrap">
                        <span className="cur">৳</span>
                        <input
                          type="number"
                          placeholder="0"
                          value={form.payerAmounts[id] || ''}
                          onChange={(e) =>
                            updateForm({
                              payerAmounts: {
                                ...form.payerAmounts,
                                [id]: e.target.value,
                              },
                            })
                          }
                          inputMode="decimal"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="split-note">Make sure amounts add up to the total.</div>
            </>
          )}
        </div>

        <div className="field">
          <label>Split between</label>
          <div className="people-grid">
            {members.map((m) => (
              <button
                key={m.id}
                className={`person-chip ${form.splitIds.includes(m.id) ? 'active' : ''}`}
                aria-pressed={form.splitIds.includes(m.id)}
                onClick={() => toggleSplit(m.id)}
              >
                <Avatar member={m} size={24} />
                <span>{m.name}</span>
              </button>
            ))}
          </div>
          <div className="split-note">Cost divided equally among selected.</div>
        </div>

        {error && <div className="error-msg">{error}</div>}
        <button className="submit-btn" onClick={handleSubmit} disabled={submitting}>
          {submitting ? (
            <FiLoader size={16} className="spin" />
          ) : (
            editingExpense ? 'Save Changes' : 'Add Expense'
          )}
        </button>
      </div>
    </div>
  );
}
