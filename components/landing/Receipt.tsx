import { CATEGORIES } from '@/lib/constants';
import { money } from '@/lib/helpers';
import { Expense } from '@/lib/types';
import Avatar from '../Avatar';
import CategoryIcon from '../CategoryIcon';
import { memberById } from './demoTrip';

export default function Receipt({ expense }: { expense: Expense }) {
  const payers = expense.payers.map((p) => memberById(p.id));

  return (
    <div className="ld-paper">
      <div className="ld-receipt">
        <div className="ld-receipt-top">
          <span className="ld-receipt-icon" style={{ background: CATEGORIES[expense.category].color }}>
            <CategoryIcon category={expense.category} size={15} />
          </span>
          <span className="ld-receipt-amount">{money(expense.amount)}</span>
        </div>
        <div className="ld-receipt-title">{expense.title}</div>
        <div className="ld-receipt-payer">
          {payers.map((m) => <Avatar key={m.id} member={m} size={20} />)}
          <span>{payers.map((m) => m.name).join(' and ')} paid</span>
        </div>
      </div>
    </div>
  );
}
