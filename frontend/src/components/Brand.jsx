import { BadgeHelp } from 'lucide-react';

export default function Brand({ compact = false }) {
  return (
    <div className={`brand-lockup${compact ? ' brand-compact' : ''}`}>
      <span className="brand-mark"><BadgeHelp size={21} strokeWidth={2.5} /></span>
      <span className="brand-name">fixo<span>.</span></span>
    </div>
  );
}
