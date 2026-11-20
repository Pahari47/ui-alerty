export function StatusPill() {
  return (
    <g id="night-status-pill" className="ns-pill ns-fx">
      <rect x="1136" y="154" width="212" height="30" rx="8" fill="var(--card)" stroke="var(--border)" />
      <circle cx="1154" cy="169" r="4" fill="var(--brand)" />
      <text x="1166" y="169" className="ns-pill-label">
        All systems operational
      </text>
    </g>
  );
}
