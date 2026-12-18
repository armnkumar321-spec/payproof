import Stamp from './Stamp';
import { rupees, indianDateTime } from '@/lib/format';

function twoLines(name, upi) {
  if (!name && !upi) return null;
  return (
    <>
      {name}
      {name && upi ? <br /> : null}
      {upi}
    </>
  );
}

// What Gemini read from the screenshot, laid out like a printed slip, with the verdict stamped on top.
export default function ReceiptCard({ check }) {
  const x = check.extracted || {};
  const rows = [
    ['Status', x.status],
    ['UTR / Ref No', x.utr],
    ['App ka Txn ID', x.appTxnId],
    ['Date, time', x.transactionDateTime ? indianDateTime(x.transactionDateTime) : x.dateTimeText],
    ['Paid to', twoLines(x.payeeName, x.payeeUpi)],
    ['Paid by', twoLines(x.payerName, x.payerUpi)],
    ['Phone ki ghadi', x.statusBarTime],
    ['App', x.app],
  ].filter(([, v]) => v);

  return (
    <div className="receipt">
      <p className="r-title">Screenshot se padha gaya</p>
      <p className="r-amount">{rupees(x.amount)}</p>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: 'contents' }}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="r-foot">Image save nahi ki gayi</p>
      <Stamp verdict={check.verdict} />
    </div>
  );
}
