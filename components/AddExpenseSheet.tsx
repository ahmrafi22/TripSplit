'use client';

import { useState, useEffect } from 'react';
import { Member, ExpenseForm, CategoryKey, Expense } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { money, initials } from '@/lib/helpers';
import { newForm } from '@/lib/data';
import { FiX } from 'react-icons/fi';
import Avatar from './Avatar';
import CategoryIcon from './CategoryIcon';

interface AddExpenseSheetProps {
  open: boolean;
  members: Member[];
  onClose: () => void;
  onSubmit: (expense: Expense) => void;
}

export default function AddExpenseSheet({
  open,
  members,
  onClose,
  onSubmit,
}: AddExpenseSheetProps) {
  const [form, setForm] = useState<ExpenseForm>(() => newForm(members));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(newForm(members));
      setError('');
    }
  }, [open, members]);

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

  function handleSubmit() {
    const total = parseFloat(form.amount);
    if (!form.title.trim()) {
      setError('Please add a title for this expense.');
      return;
    }
    if (!total || total <= 0) {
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
      const sum = payers.reduce((s, p) => s + p.amount, 0);
      if (Math.abs(sum - total) > 0.5) {
        setError(
          `Payer amounts (${money(sum)}) must add up to the total (${money(total)}).`
        );
        return;
      }
    }

    onSubmit({
      id: 'e' + Date.now(),
      title: form.title.trim(),
      category: form.category,
      amount: total,
      ts: Date.now(),
      payers,
      split: form.splitIds,
    });
  }

  const multiPayer = form.payerIds.length > 1;

  return (
    <div
      className={`sheet-backdrop ${open ? 'open' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet">
        <div className="sheet-handle" />
        <button className="close-x" onClick={onClose}>
          <FiX size={18} color="#12302D" strokeWidth={2.5} />
        </button>
        <div className="sheet-title">Add Expense</div>

        <div className="field">
          <label>What was it for?</label>
          <input
            type="text"
            placeholder="e.g. Dinner at the beach"
            value={form.title}
            onChange={(e) => updateForm({ title: e.target.value })}
          />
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
        <button className="submit-btn" onClick={handleSubmit}>
          Add Expense
        </button>
      </div>
    </div>
  );
}
