const MARK = { pass: '✓', warn: '!', fail: '✗', skip: '–' };
const WORD = { pass: 'Theek', warn: 'Dhyan do', fail: 'Gadbad', skip: 'Chhoda' };

export default function RuleList({ checks = [] }) {
  return (
    <ul className="rules">
      {checks.map((c) => (
        <li key={c.id}>
          <span className={`mark ${c.result}`} aria-hidden="true">
            {MARK[c.result]}
          </span>
          <div>
            <p className="label">
              {c.label} <span className="sr-only">({WORD[c.result]})</span>
            </p>
            <p className="detail">{c.detail}</p>
          </div>
          <span className="pts">{c.points ? `+${c.points}` : ''}</span>
        </li>
      ))}
    </ul>
  );
}
