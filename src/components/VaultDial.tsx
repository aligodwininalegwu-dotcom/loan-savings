/** A slowly turning safe dial: the outer scale goes one way, the handle the other. Pure decoration. */
export function VaultDial({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <circle cx="100" cy="100" r="97" fill="none" stroke="#d9b86a" strokeOpacity="0.45" strokeWidth="1" />

      <g className="dial-turn">
        {Array.from({ length: 60 }, (_, i) => (
          <line key={i} x1="100" y1="8" x2="100" y2={i % 5 ? 14 : 21} stroke="#d9b86a" strokeWidth={i % 5 ? 1 : 2} strokeOpacity={i % 5 ? 0.6 : 1} transform={`rotate(${i * 6} 100 100)`} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <text key={i} x="100" y="35" textAnchor="middle" fontSize="9" fill="#ead9ac" transform={`rotate(${i * 30} 100 100)`}>{i * 5}</text>
        ))}
      </g>

      <circle cx="100" cy="100" r="56" fill="#17325c" stroke="#a67c2e" strokeWidth="2" />

      <g className="dial-turn-back">
        {[0, 120, 240].map((a) => (
          <g key={a} transform={`rotate(${a} 100 100)`}>
            <line x1="100" y1="100" x2="100" y2="56" stroke="#d9b86a" strokeWidth="6" strokeLinecap="round" />
            <circle cx="100" cy="54" r="7" fill="#ead9ac" />
          </g>
        ))}
      </g>

      <circle cx="100" cy="100" r="19" fill="#0f2340" stroke="#d9b86a" strokeWidth="2.5" />
      <path d="M95 91v18M95 100.5l11-9.5M98.5 98l8.500 11" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      {/* Fixed pointer the numbers pass under */}
      <path d="M94 0h12l-6 10z" fill="#ffffff" />
    </svg>
  );
}
