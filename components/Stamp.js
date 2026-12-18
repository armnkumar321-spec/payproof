import { VERDICTS } from '@/lib/rules';

export default function Stamp({ verdict }) {
  const v = VERDICTS[verdict] || VERDICTS.unverified;
  const tone = v.tone === 'bad' ? '' : v.tone;
  return (
    <div className={`stamp ${tone}`} role="img" aria-label={`Faisla: ${v.stamp}`}>
      {v.stamp}
      <small>PayProof</small>
    </div>
  );
}

export function VerdictChip({ verdict }) {
  const v = VERDICTS[verdict] || VERDICTS.unverified;
  return <span className={`verdict-chip ${v.tone}`}>{v.stamp}</span>;
}
