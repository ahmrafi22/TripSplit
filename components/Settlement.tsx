import { FiArrowRight, FiCheckCircle } from 'react-icons/fi';
import { CATEGORIES } from '@/lib/constants';
import { balances, computeSettlements, money, spendingByCategory, totalSpent } from '@/lib/helpers';
import { categoryName } from '@/lib/tripTypes';
import { CategoryKey, Expense, Member } from '@/lib/types';
import { useTripType } from '@/lib/useTripType';
import Avatar from './Avatar';
import CategoryIcon from './CategoryIcon';
import EmptyState from './EmptyState';

interface Props {
  members: Member[];
  expenses: Expense[];
  /** The signed-in user, who is addressed as "you" */
  userId?: string;
}

const isYou = (member: Member, userId?: string) => !!userId && member.user_id === userId;

export function BalanceTable({ members, expenses, userId }: Props) {
  const bals = balances(members, expenses);

  return (
    <section className="settle-table-wrap">
      <h2 className="panel-head">Who paid what</h2>
      <div className="settle-table">
        <div className="settle-colheads">
          <span className="ch-name">Member</span>
          <span className="ch-paid">Paid</span>
          <span className="ch-bal">Balance</span>
        </div>
        {bals.map((b) => {
          const member = members.find((m) => m.id === b.id);
          if (!member) return null;
          const sign = b.balance > 0.5 ? 'pos' : b.balance < -0.5 ? 'neg' : 'zero';
          return (
            <div key={b.id} className="settle-row">
              <Avatar member={member} size={32} />
              <div className="s-name">
                {b.name}{isYou(member, userId) && <small> (you)</small>}
              </div>
              <div className="s-paid">{money(b.paid)}</div>
              <div className={`s-bal ${sign}`}>
                {sign === 'pos' ? '+\u2009' : sign === 'neg' ? '−\u2009' : ''}{money(Math.abs(b.balance))}
              </div>
            </div>
          );
        })}
        <div className="settle-row settle-total">
          <div className="s-name">Total</div>
          <div className="s-paid">{money(totalSpent(expenses))}</div>
        </div>
      </div>
    </section>
  );
}

/** `notice` is shown above the plan when it may be out of date. */
export function SettlementPlan({ members, expenses, userId, notice }: Props & { notice?: string }) {
  const payments = computeSettlements(balances(members, expenses));

  return (
    <section>
      <div className="section-head">
        <h2 className="section-title">Settlement Plan</h2>
        {payments.length > 0 && (
          <div className="section-sub">{payments.length} payment{payments.length !== 1 ? 's' : ''}</div>
        )}
      </div>
      {notice && <p className="settle-notice">{notice}</p>}
      <div className="settle-plan">
        {payments.length === 0 ? (
          <EmptyState
            title="Nothing to settle"
            subtitle="Every balance is already even."
            icon={<FiCheckCircle size={36} strokeWidth={1.5} />}
          />
        ) : (
          <div className="settle-plan-list">
            {payments.map((t) => {
              const from = members.find((m) => m.id === t.from);
              const to = members.find((m) => m.id === t.to);
              if (!from || !to) return null;
              return (
                <div key={t.from + t.to} className="settle-card">
                  <div className="settle-avatars">
                    <Avatar member={from} size={34} />
                    <FiArrowRight size={16} className="settle-arrow" />
                    <Avatar member={to} size={34} />
                  </div>
                  <div className="settle-text">
                    {isYou(from, userId)
                      ? <><b>You</b> pay <b>{to.name}</b></>
                      : <><b>{from.name}</b> pays <b>{isYou(to, userId) ? 'you' : to.name}</b></>}
                  </div>
                  <div className="settle-amt">{money(t.amount)}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function CategoryBreakdown({ expenses }: { expenses: Expense[] }) {
  const tripType = useTripType();
  const cats = spendingByCategory(expenses);
  if (cats.length === 0) return null;
  const total = totalSpent(expenses);

  return (
    <section className="cat-breakdown-wrap">
      <h2 className="panel-head">
        Spending by category
        <span>{money(total)}</span>
      </h2>
      <div className="cat-breakdown">
        {cats.map(([key, amount]) => {
          const cat = CATEGORIES[key as CategoryKey];
          if (!cat) return null;
          const share = (amount / total) * 100;
          return (
            <div key={key} className="cat-bar-row">
              <div className="cat-bar-icon" style={{ background: cat.color }}>
                <CategoryIcon category={key as CategoryKey} size={16} />
              </div>
              <div className="cat-bar-info">
                <div className="cat-bar-top">
                  {categoryName(tripType, key as CategoryKey)} <small>{Math.round(share)}%</small>
                  <span className="cat-bar-amount">{money(amount)}</span>
                </div>
                <div className="cat-bar-track">
                  <div className="cat-bar-fill" style={{ width: `${share}%`, background: cat.color }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
