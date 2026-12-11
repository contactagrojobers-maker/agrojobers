// Étoiles de notation (demi-étoiles comprises). Rien n'est affiché sans avis validé.
export default function Stars({ rating, big = false }) {
  if (!rating || !rating.count) return null;
  const full = Math.floor(rating.avg), half = rating.avg - full >= 0.5;
  const stars = '★'.repeat(full) + (half ? '⯨' : '') + '☆'.repeat(5 - full - (half ? 1 : 0));
  return (
    <p className={`stars ${big ? 'big' : ''}`} aria-label={`Note ${rating.avg} sur 5`}>
      <span>{stars}</span> {String(rating.avg).replace('.', ',')} · {rating.count} avis
    </p>
  );
}
