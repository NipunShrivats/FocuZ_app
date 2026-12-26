import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface FocusLogoProps {
  size?: number;
  variant?: 'dark' | 'light' | 'mark-dark' | 'mark-light';
  radius?: number;
}

/**
 * Crisp vector padlock logo for Focus (matches focus-app-icon-{dark,light}.svg).
 * - "dark": white padlock on black square
 * - "light": black padlock on white square
 * - "mark-dark": black padlock on transparent background
 * - "mark-light": white padlock on transparent background
 */
export function FocusLogo({ size = 32, variant = 'dark', radius = 22 }: FocusLogoProps) {
  const showBg = variant === 'dark' || variant === 'light';
  const bgColor = variant === 'dark' ? '#000000' : '#FFFFFF';
  const fgColor = variant === 'dark' || variant === 'mark-light' ? '#FFFFFF' : '#000000';

  const mark = (
    <>
      {/* Shackle */}
      <Path
        d="M20 47V25C20 13.954 28.954 5 40 5C51.046 5 60 13.954 60 25V47"
        stroke={fgColor}
        strokeWidth={10}
        fill="none"
        strokeLinecap="butt"
      />
      {/* Lock body */}
      <Rect
        x={9}
        y={47}
        width={62}
        height={48}
        rx={11}
        ry={11}
        stroke={fgColor}
        strokeWidth={10}
        fill="none"
      />
      {/* Keyhole */}
      <Rect x={35} y={60} width={10} height={22} rx={5} ry={5} fill={fgColor} />
    </>
  );

  if (!showBg) {
    return (
      <Svg width={size} height={size} viewBox="0 0 80 100">
        {mark}
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect width={100} height={100} rx={radius} ry={radius} fill={bgColor} />
      <Path
        d="M20 47V25C20 13.954 28.954 5 40 5C51.046 5 60 13.954 60 25V47"
        stroke={fgColor}
        strokeWidth={10}
        fill="none"
        transform="translate(25.2 19) scale(0.62)"
      />
      <Rect
        x={9}
        y={47}
        width={62}
        height={48}
        rx={11}
        ry={11}
        stroke={fgColor}
        strokeWidth={10}
        fill="none"
        transform="translate(25.2 19) scale(0.62)"
      />
      <Rect
        x={35}
        y={60}
        width={10}
        height={22}
        rx={5}
        ry={5}
        fill={fgColor}
        transform="translate(25.2 19) scale(0.62)"
      />
    </Svg>
  );
}
