/** Loading text whose letters roll over one by one. Plain CSS, so it also moves while scripts still load. */
export default function RandomLetterSwap({ label }: { label: string }) {
  const letters = [...label];

  return (
    <span className="letter-swap" role="status" aria-label={label}>
      {letters.map((letter, i) => (
        <span
          key={i}
          data-letter={letter}
          aria-hidden
          // Mixes up the order without being random, which would differ between server and browser
          style={{ animationDelay: `${((i * 7) % letters.length) * 0.06}s` }}
        >
          {letter}
        </span>
      ))}
    </span>
  );
}
