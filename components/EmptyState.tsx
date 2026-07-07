'use client';

import { FiMessageSquare } from 'react-icons/fi';

interface EmptyStateProps {
  title: string;
  subtitle: string;
}

export default function EmptyState({ title, subtitle }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <FiMessageSquare size={44} />
      <p>
        <b style={{ color: '#EAF3F1', display: 'block', marginBottom: 4 }}>{title}</b>
        {subtitle}
      </p>
    </div>
  );
}
