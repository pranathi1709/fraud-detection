interface Props {
  status: string;
}

const colors: Record<string, string> = {
  completed: 'bg-green-900 text-green-300',
  pending: 'bg-yellow-900 text-yellow-300',
  failed: 'bg-red-900 text-red-300',
  flagged: 'bg-red-900 text-red-400 border border-red-700',
  reversed: 'bg-slate-700 text-slate-300',
  active: 'bg-green-900 text-green-300',
  blocked: 'bg-red-900 text-red-300',
};

export default function StatusBadge({ status }: Props) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold capitalize ${colors[status] || 'bg-slate-700 text-slate-300'}`}>
      {status}
    </span>
  );
}
