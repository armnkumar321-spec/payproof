// A round ink stamp with a teacher's red-pen tick.
export default function Logo({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="none" stroke="#2340a8" strokeWidth="2.6" />
      <circle cx="16" cy="16" r="10.4" fill="none" stroke="#2340a8" strokeWidth="1.2" strokeDasharray="2 1.6" />
      <path d="M10.2 16.4l3.9 3.9 7.8-8.6" fill="none" stroke="#c1272d" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
