import React from 'react';
import type {MonsterDefinition} from '../types/game';

interface MonsterPreviewProps {
  monster: MonsterDefinition;
  size?: number;
  className?: string;
  locked?: boolean;
}

export const MonsterPreview: React.FC<MonsterPreviewProps> = ({
  monster,
  size = 96,
  className = '',
  locked = false,
}) => {
  const {palette, archetype, accessory} = monster;

  return (
    <svg
      width={size}
      height={size}
      viewBox="-62 -68 124 126"
      className={`${locked ? 'opacity-45 grayscale' : ''} ${className}`}
      role="img"
      aria-label={`${monster.name} preview`}
    >
      {/* Rainbow aura for stage 3 prism/special */}
      {accessory === 'rainbow_aura' && (
        <g opacity="0.22">
          <circle cx="0" cy="0" r="56" fill="#A78BFA" />
          <circle cx="0" cy="0" r="50" fill="#38BDF8" />
          <circle cx="0" cy="0" r="44" fill="#FFB703" />
        </g>
      )}

      {/* Ground shadow */}
      <ellipse cx="0" cy="39" rx="30" ry="8" fill="#2A1F3D" opacity="0.14" />

      {/* Ears / fins */}
      {archetype === 'cub' && (
        <g stroke={palette.outline} strokeWidth="4">
          <circle cx="-26" cy="-26" r="13" fill={palette.body} />
          <circle cx="26" cy="-26" r="13" fill={palette.body} />
          <circle cx="-26" cy="-26" r="6.5" fill={palette.belly} stroke="none" />
          <circle cx="26" cy="-26" r="6.5" fill={palette.belly} stroke="none" />
        </g>
      )}
      {(archetype === 'fin' || accessory === 'coral_wings') && (
        <g fill={palette.accent} stroke={palette.outline} strokeWidth="3.5">
          <ellipse cx="-38" cy="2" rx="14" ry="8" />
          <ellipse cx="38" cy="2" rx="14" ry="8" />
        </g>
      )}

      {/* Little feet */}
      <g fill={palette.bodyShade} stroke={palette.outline} strokeWidth="3.5">
        <ellipse cx="-16" cy="33" rx="10" ry="6" />
        <ellipse cx="16" cy="33" rx="10" ry="6" />
      </g>

      {/* Main body */}
      {archetype === 'puff' ? (
        <ellipse
          cx="0"
          cy="0"
          rx="39"
          ry="35"
          fill={palette.body}
          stroke={palette.outline}
          strokeWidth="4.2"
        />
      ) : archetype === 'sprout' ? (
        <ellipse
          cx="0"
          cy="2"
          rx="35"
          ry="37"
          fill={palette.body}
          stroke={palette.outline}
          strokeWidth="4.2"
        />
      ) : (
        <circle
          cx="0"
          cy="0"
          r="37"
          fill={palette.body}
          stroke={palette.outline}
          strokeWidth="4.2"
        />
      )}

      {/* Cel shade & belly */}
      <ellipse cx="0" cy="17" rx="28" ry="16" fill={palette.bodyShade} opacity="0.32" />
      <ellipse cx="0" cy="14" rx="20" ry="13" fill={palette.belly} opacity="0.92" />

      {/* Glossy highlight */}
      <ellipse cx="-14" cy="-18" rx="12" ry="6" fill="#FFFFFF" opacity="0.58" transform="rotate(-18 -14 -18)" />
      <circle cx="-3" cy="-24" r="3" fill="#FFFFFF" opacity="0.8" />

      {/* Head accessories */}
      {accessory === 'leaf' && (
        <ellipse
          cx="7"
          cy="-40"
          rx="12"
          ry="6"
          fill="#10B981"
          stroke={palette.outline}
          strokeWidth="3.2"
          transform="rotate(-14 7 -40)"
        />
      )}
      {accessory === 'sprinkle_crown' && (
        <g>
          <ellipse cx="0" cy="-35" rx="19" ry="7" fill="#FFFFFF" stroke={palette.outline} strokeWidth="3" />
          <rect x="-12" y="-38" width="4" height="6" rx="1.5" fill="#FBBF24" />
          <rect x="-4" y="-40" width="4" height="6" rx="1.5" fill="#38BDF8" />
          <rect x="4" y="-39" width="4" height="6" rx="1.5" fill="#34D399" />
          <rect x="11" y="-37" width="4" height="5" rx="1.5" fill="#FF4F7B" />
        </g>
      )}
      {accessory === 'cocoa_horns' && (
        <g fill="#F59E0B" stroke={palette.outline} strokeWidth="3">
          <polygon points="-22,-27 -14,-49 -6,-30" />
          <polygon points="22,-27 14,-49 6,-30" />
        </g>
      )}
      {accessory === 'wafer_halo' && (
        <ellipse cx="0" cy="-46" rx="20" ry="5" fill="none" stroke="#FBBF24" strokeWidth="5" />
      )}
      {accessory === 'jelly_cap' && (
        <g>
          <ellipse cx="0" cy="-31" rx="29" ry="13" fill={palette.accent} stroke={palette.outline} strokeWidth="3.5" />
          <circle cx="-12" cy="-34" r="4" fill="#FFFFFF" opacity="0.8" />
          <circle cx="10" cy="-30" r="3" fill="#FFFFFF" opacity="0.7" />
        </g>
      )}
      {accessory === 'dew_antennas' && (
        <g stroke={palette.outline} strokeWidth="3">
          <line x1="-10" y1="-34" x2="-18" y2="-52" />
          <line x1="10" y1="-34" x2="18" y2="-52" />
          <circle cx="-18" cy="-52" r="6.5" fill="#2DD4BF" />
          <circle cx="18" cy="-52" r="6.5" fill="#2DD4BF" />
        </g>
      )}
      {accessory === 'bubble_crest' && (
        <g fill="#BAE6FD" stroke={palette.outline} strokeWidth="2.8">
          <circle cx="0" cy="-40" r="8" />
          <circle cx="10" cy="-35" r="5" />
        </g>
      )}
      {(accessory === 'star_crown' || accessory === 'rainbow_aura') && (
        <g>
          <polygon
            points="-18,-31 -20,-49 -6,-39 0,-54 6,-39 20,-49 18,-31"
            fill="#FFB703"
            stroke={palette.outline}
            strokeWidth="3.2"
          />
          <circle cx="0" cy="-38" r="4" fill="#FF4F7B" />
        </g>
      )}
      {accessory === 'gold_bow' && (
        <g fill="#FBBF24" stroke={palette.outline} strokeWidth="3">
          <ellipse cx="-10" cy="-38" rx="9" ry="6" />
          <ellipse cx="10" cy="-38" rx="9" ry="6" />
          <circle cx="0" cy="-38" r="4.5" />
        </g>
      )}

      {/* Cheeks */}
      <ellipse cx="-18" cy="4" rx="6" ry="3.5" fill={palette.cheek} opacity="0.58" />
      <ellipse cx="18" cy="4" rx="6" ry="3.5" fill={palette.cheek} opacity="0.58" />

      {/* Eyes */}
      <circle cx="-12" cy="-5" r="6.2" fill={palette.outline} />
      <circle cx="12" cy="-5" r="6.2" fill={palette.outline} />
      <circle cx="-14" cy="-7" r="2.4" fill="#FFFFFF" />
      <circle cx="10" cy="-7" r="2.4" fill="#FFFFFF" />
      <circle cx="-10.2" cy="-3" r="1.1" fill="#FFFFFF" />
      <circle cx="13.8" cy="-3" r="1.1" fill="#FFFFFF" />

      {/* Smile */}
      <path
        d="M -7 5 Q 0 13 7 5"
        fill="none"
        stroke={palette.outline}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
};
