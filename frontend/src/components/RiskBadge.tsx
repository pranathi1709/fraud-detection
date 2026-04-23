interface Props {
  level: string | null | undefined;
  probability?: number | null;
}

const colors: Record<string, string> = {
  LOW: 'bg-green-900 text-green-300 border-green-700',
  MEDIUM: 'bg-yellow-900 text-yellow-300 border-yellow-700',
  HIGH: 'bg-orange-900 text-orange-300 border-orange-700',
  CRITICAL: 'bg-red-900 text-red-300 border-red-700 animate-pulse',
};

export default function RiskBadge({ level, probability }: Props) {
  if (!level) return <span className="text-slate-500 text-xs">N/A</span>;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-semibold ${colors[level] || 'bg-slate-700 text-slate-300 border-slate-600'}`}>
      {level}
      {probability !== null && probability !== undefined && (
        <span className="opacity-75">({(probability * 100).toFixed(0)}%)</span>
      )}
    </span>
  );
}
