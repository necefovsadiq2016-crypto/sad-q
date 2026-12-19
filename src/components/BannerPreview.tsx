import { useId } from 'react';
import { BannerConfig, BannerEmblemId, BannerPatternId } from '../game/types';

interface BannerPreviewProps {
  banner: Pick<BannerConfig, 'primaryHex' | 'secondaryHex' | 'emblem'> & {
    pattern?: BannerPatternId;
  };
  size?: number;
  className?: string;
}

function renderPattern(pattern: BannerPatternId, primary: string, secondary: string) {
  switch (pattern) {
    case 'splitV':
      return (
        <>
          <rect x="0" y="0" width="50" height="125" fill={primary} />
          <rect x="50" y="0" width="50" height="125" fill={secondary} opacity="0.32" />
          <rect x="48.5" y="0" width="3" height="125" fill={secondary} opacity="0.7" />
        </>
      );
    case 'splitH':
      return (
        <>
          <rect x="0" y="0" width="100" height="54" fill={primary} />
          <rect x="0" y="54" width="100" height="71" fill={secondary} opacity="0.32" />
          <rect x="0" y="52.5" width="100" height="3" fill={secondary} opacity="0.7" />
        </>
      );
    case 'quarter':
      return (
        <>
          <rect x="0" y="0" width="100" height="125" fill={primary} />
          <rect x="50" y="0" width="50" height="54" fill={secondary} opacity="0.32" />
          <rect x="0" y="54" width="50" height="71" fill={secondary} opacity="0.32" />
          <line x1="50" y1="0" x2="50" y2="125" stroke={secondary} strokeWidth="2" opacity="0.55" />
          <line x1="0" y1="54" x2="100" y2="54" stroke={secondary} strokeWidth="2" opacity="0.55" />
        </>
      );
    case 'chevron':
      return (
        <>
          <rect x="0" y="0" width="100" height="125" fill={primary} />
          <polygon points="0,78 50,36 100,78 100,98 50,56 0,98" fill={secondary} opacity="0.35" />
          <polygon points="0,80 50,38 100,80 100,86 50,44 0,86" fill={secondary} opacity="0.65" />
        </>
      );
    case 'saltire':
      return (
        <>
          <rect x="0" y="0" width="100" height="125" fill={primary} />
          <line x1="0" y1="6" x2="100" y2="112" stroke={secondary} strokeWidth="14" opacity="0.34" />
          <line x1="100" y1="6" x2="0" y2="112" stroke={secondary} strokeWidth="14" opacity="0.34" />
          <line x1="0" y1="6" x2="100" y2="112" stroke={secondary} strokeWidth="2.5" opacity="0.65" />
          <line x1="100" y1="6" x2="0" y2="112" stroke={secondary} strokeWidth="2.5" opacity="0.65" />
        </>
      );
    case 'crossField':
      return (
        <>
          <rect x="0" y="0" width="100" height="125" fill={primary} />
          <rect x="41" y="0" width="18" height="125" fill={secondary} opacity="0.35" />
          <rect x="0" y="45" width="100" height="18" fill={secondary} opacity="0.35" />
          <rect x="48.5" y="0" width="3" height="125" fill={secondary} opacity="0.6" />
          <rect x="0" y="52.5" width="100" height="3" fill={secondary} opacity="0.6" />
        </>
      );
    case 'stripes':
      return (
        <>
          <rect x="0" y="0" width="100" height="125" fill={primary} />
          {[16, 40, 64, 88].map((sx) => (
            <rect key={sx} x={sx} y="0" width="10" height="125" fill={secondary} opacity="0.28" />
          ))}
        </>
      );
    case 'solid':
    default:
      return <rect x="0" y="0" width="100" height="125" fill={primary} />;
  }
}

function renderEmblem(emblem: BannerEmblemId, color: string) {
  switch (emblem) {
    case 'crown':
      return (
        <path
          d="M25 58 L20 35 L36 45 L50 24 L64 45 L80 35 L75 58 Z M26 63 L74 63 L74 71 L26 71 Z"
          fill={color}
        />
      );
    case 'swords':
      return (
        <g stroke={color} strokeWidth="5.5" strokeLinecap="round" fill={color}>
          <line x1="27" y1="27" x2="73" y2="73" />
          <line x1="73" y1="27" x2="27" y2="73" />
          <line x1="26" y1="53" x2="46" y2="73" strokeWidth="4.2" />
          <line x1="74" y1="53" x2="54" y2="73" strokeWidth="4.2" />
          <circle cx="24" cy="76" r="3.5" stroke="none" />
          <circle cx="76" cy="76" r="3.5" stroke="none" />
        </g>
      );
    case 'crescent':
      return (
        <g fill={color}>
          <path d="M56 24 A24 24 0 1 0 56 72 A18.5 18.5 0 1 1 56 24 Z" />
          <polygon points="69,39 71.4,45 77.5,45 72.5,48.8 74.5,54.8 69,51.2 63.5,54.8 65.5,48.8 60.5,45 66.6,45" />
        </g>
      );
    case 'eagle':
      return (
        <path
          d="M50 22 L56 35 L82 28 L66 49 L77 62 L57 57 L50 76 L43 57 L23 62 L34 49 L18 28 L44 35 Z"
          fill={color}
        />
      );
    case 'doubleEagle':
      return (
        <path
          d="M42 25 L35 22 L39 32 L18 27 L32 45 L21 55 L36 53 L41 64 L50 78 L59 64 L64 53 L79 55 L68 45 L82 27 L61 32 L65 22 L58 25 L50 34 Z M48 20 L50 14 L52 20 Z"
          fill={color}
        />
      );
    case 'lion':
      return (
        <path
          d="M50 20 C62 20 70 29 68 40 C72 45 70 56 63 60 L66 76 L55 69 L50 78 L45 69 L34 76 L37 60 C30 56 28 45 32 40 C30 29 38 20 50 20 Z"
          fill={color}
        />
      );
    case 'wolf':
      return (
        <path
          d="M32 22 L42 36 L58 36 L68 22 L72 44 L64 58 L50 76 L36 58 L28 44 Z M43 46 L46 49 L41 49 Z M57 46 L59 49 L54 49 Z"
          fill={color}
          fillRule="evenodd"
        />
      );
    case 'sun':
      return (
        <g fill={color}>
          <circle cx="50" cy="50" r="14" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <polygon
              key={deg}
              points="50,18 45,32 55,32"
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
        </g>
      );
    case 'fleur':
      return (
        <path
          d="M50 18 C58 30 58 44 52 54 L66 44 C76 38 80 48 68 58 L56 60 L62 72 L53 68 L50 80 L47 68 L38 72 L44 60 L32 58 C20 48 24 38 34 44 L48 54 C42 44 42 30 50 18 Z M34 55 L66 55 L66 61 L34 61 Z"
          fill={color}
        />
      );
    case 'cross':
      return (
        <path
          d="M42 20 L58 20 L55 43 L76 40 L76 58 L55 55 L58 78 L42 78 L45 55 L24 58 L24 40 L45 43 Z"
          fill={color}
        />
      );
    case 'axe':
      return (
        <g fill={color}>
          <rect x="46.5" y="20" width="7" height="60" rx="2" />
          <path d="M50 32 L76 23 C81 36 81 51 74 60 L50 47 Z" />
          <path d="M50 32 L24 23 C19 36 19 51 26 60 L50 47 Z" />
        </g>
      );
    case 'star':
      return (
        <polygon
          points="50,19 58,39 80,41 63,56 68,77 50,65 32,77 37,56 20,41 42,39"
          fill={color}
        />
      );
    case 'anchor':
      return (
        <g fill="none" stroke={color} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="27" r="6" />
          <line x1="50" y1="33" x2="50" y2="74" />
          <line x1="34" y1="44" x2="66" y2="44" />
          <path d="M27 59 C30 73 42 77 50 77 C58 77 70 73 73 59" />
          <polygon points="22,60 29,51 33,61" fill={color} stroke="none" />
          <polygon points="78,60 71,51 67,61" fill={color} stroke="none" />
        </g>
      );
    case 'shield':
    default:
      return (
        <path
          d="M50 23 L73 31 L71 52 C69 65 59 73 50 79 C41 73 31 65 29 52 L27 31 Z"
          fill="none"
          stroke={color}
          strokeWidth="6.5"
        />
      );
  }
}

export function BannerPreview({ banner, size = 40, className = '' }: BannerPreviewProps) {
  const clipId = useId().replace(/:/g, '');
  const pattern = banner.pattern ?? 'chevron';

  return (
    <svg
      width={size}
      height={Math.round(size * 1.25)}
      viewBox="0 0 100 125"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M6 6 L94 6 L94 88 L50 118 L6 88 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {renderPattern(pattern, banner.primaryHex, banner.secondaryHex)}
        {renderEmblem(banner.emblem, banner.secondaryHex)}
      </g>
      <path
        d="M6 6 L94 6 L94 88 L50 118 L6 88 Z"
        fill="none"
        stroke={banner.secondaryHex}
        strokeWidth="5.5"
      />
      <path
        d="M14 14 L86 14 L86 83 L50 107 L14 83 Z"
        fill="none"
        stroke={banner.secondaryHex}
        strokeWidth="1.8"
        opacity="0.48"
      />
    </svg>
  );
}
