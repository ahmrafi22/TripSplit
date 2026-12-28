import type { ReactNode } from 'react';
import { FiFileText } from 'react-icons/fi';

interface EmptyStateProps {
  title: string;
  subtitle: string;
  icon?: ReactNode;
  children?: ReactNode;
}

export default function EmptyState({ title, subtitle, icon, children }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon ?? <FiFileText size={36} strokeWidth={1.5} />}
      <p>
        <b>{title}</b>
        {subtitle}
      </p>
      {children}
    </div>
  );
}
