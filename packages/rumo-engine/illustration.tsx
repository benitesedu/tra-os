import type { RumoIllustration } from './types';

export function RumoIllustrationView({
  illustration,
  day,
}: {
  illustration: RumoIllustration;
  day: number;
}) {
  const visible = new Set(illustration.revealByDay[String(Math.max(1, Math.min(5, day))) ] || []);
  const show = (layer: string) => visible.has(layer);
  const stroke = { stroke: '#D7AD55', strokeWidth: 8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg className="rumo-illustration" viewBox={illustration.viewBox} role="img" aria-label="Ilustração progressiva do observatório">
      {show('sky') && <rect width="800" height="500" rx="26" fill="#151A22" />}
      {show('signal-light') && <circle cx="645" cy="86" r="25" fill="#79C8A3" opacity=".9" />}
      {show('signal-light') && <circle cx="645" cy="86" r="48" fill="none" stroke="#79C8A3" strokeOpacity=".25" strokeWidth="4" />}
      {show('ground') && <path d="M85 420H720" stroke="#2B323D" strokeWidth="14" strokeLinecap="round" />}
      {show('ruins') && <path d="M120 420V300L190 240L250 300V420M120 300H250" stroke="#596270" strokeWidth="10" strokeLinejoin="round" />}
      {show('foundation') && <path d="M250 420V350L330 285L410 350V420M250 350H410" {...stroke} />}
      {show('tower') && <path d="M330 285V185H410V350M330 220H410M353 185V155H387V185" {...stroke} />}
      {show('tower') && <><rect x="343" y="235" width="14" height="20" rx="3" fill="#79C8A3" /><rect x="363" y="235" width="14" height="20" rx="3" fill="#2B323D" /><rect x="383" y="235" width="14" height="20" rx="3" fill="#2B323D" /></>}
      {show('map-room') && <path d="M450 420V280L540 220L630 280V420M540 220V180M510 180H570" {...stroke} />}
      {show('map-room') && <><path d="M478 350H542L604 318" fill="none" stroke="#79C8A3" strokeWidth="4" strokeDasharray="8 8" /><circle cx="478" cy="350" r="9" fill="#79C8A3" /><circle cx="542" cy="350" r="9" fill="#D7AD55" /><circle cx="604" cy="318" r="9" fill="#79C8A3" /></>}
      {show('telescope') && <path d="M520 180L595 125M558 151L595 178M558 151L532 119" stroke="#79C8A3" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />}
      {show('telescope') && <circle cx="605" cy="118" r="19" fill="#79C8A3" />}
      {show('signal-light') && <path d="M605 118L645 86" stroke="#79C8A3" strokeWidth="4" strokeDasharray="10 14" />}
    </svg>
  );
}
