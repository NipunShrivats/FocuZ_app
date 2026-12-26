import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

const FOCUZ_PATH =
  'M0.00 0.00L0.00 22.00L56.00 22.00L0.00 78.00L0.00 95.76L95.76 0.00ZM100.00 100.00L100.00 78.00L44.00 78.00L100.00 22.00L100.00 4.24L4.24 100.00Z';

interface FocuZLogoProps {
  size?: number;
  variant?: 'dark' | 'light' | 'mark-dark' | 'mark-light';
  radius?: number;
}

/**
 * Crisp vector logo for FocuZ sourced from focuz-app-icon-{dark,light}.svg.
 * - "dark": white Z on black square
 * - "light": black Z on white square
 * - "mark-dark": black Z on transparent background
 * - "mark-light": white Z on transparent background
 */
export function FocuZLogo({ size = 32, variant = 'dark', radius = 22 }: FocuZLogoProps) {
  const showBg = variant === 'dark' || variant === 'light';
  const bgColor = variant === 'dark' ? '#000000' : '#FFFFFF';
  const fgColor = variant === 'dark' || variant === 'mark-light' ? '#FFFFFF' : '#000000';

  if (!showBg) {
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d={FOCUZ_PATH} fill={fgColor} />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect width={100} height={100} rx={radius} ry={radius} fill={bgColor} />
      <Path d={FOCUZ_PATH} fill={fgColor} transform="translate(22 22) scale(0.56)" />
    </Svg>
  );
}
