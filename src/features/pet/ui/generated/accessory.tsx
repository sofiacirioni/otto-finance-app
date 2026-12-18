// Generado por scripts/illustrations/generate.mjs a partir de Figma. No editar a mano.
// Ver docs/decisiones/0006-ilustraciones-svg.md.
import { Circle, Path } from 'react-native-svg';

import type { Illustration } from '../illustration';

/** Gorros (componente `Accessory` de Figma). */
export const accessoryIllustrations = {
  christmas: {
    width: 123,
    height: 99,
    frame: { x: 2.77, y: 2.97, width: 116.68, height: 92.01 },
    Content: function AccessoryChristmas() {
      return (
        <>
          <Path
            d="M58.6844 3.50193C79.8369 3.31437 100.357 16.9834 107.973 23.8413C87.7352 42.027 43.7773 77.5226 29.8449 74.0198C15.9125 70.5169 13.5282 79.9566 14.0776 85.1144C9.48243 78.1038 3.77732 63.0972 3.6675 50.7078C3.50653 32.5487 32.2437 3.73637 58.6844 3.50193Z"
            fill="#f24b41"
            strokeWidth="7"
            stroke="#461302"
          />
          <Path
            d="M68.1752 51.3928C29.8316 72.5078 20.7863 74.856 33.3986 91.368C45.8869 93.9016 70.6485 77.3145 82.6928 69.774C98.9895 59.5711 127.013 41.0496 116.697 27.9206C106.381 14.7916 106.519 30.2778 68.1752 51.3928Z"
            fill="#fafafa"
            strokeWidth="7"
            stroke="#461302"
          />
          <Circle
            cx="12.4282"
            cy="85.9769"
            r="8.9282"
            fill="#fafafa"
            strokeWidth="7"
            stroke="#461302"
          />
        </>
      );
    },
  },
  birthday: {
    width: 81,
    height: 105,
    frame: { x: 1.52, y: 3.5, width: 75, height: 101.09 },
    Content: function AccessoryBirthday() {
      return (
        <>
          <Path
            d="M3.50004 75.6444L66.4851 13.3618L69.3369 99.998C32.3084 104.084 13.6573 87.4953 3.50004 75.6444Z"
            fill="#ffe3e1"
            strokeWidth="7"
            strokeLinejoin="round"
            stroke="#461302"
          />
          <Path
            d="M67.0203 83.5C51.5203 86.5 30.0203 77.4 24.0203 59"
            strokeWidth="7"
            strokeLinecap="round"
            stroke="#461302"
            fill="none"
          />
          <Path
            d="M67.5203 59.5C56.7178 58.0714 44.3721 54.2619 42.5203 39.5"
            strokeWidth="7"
            strokeLinecap="round"
            stroke="#461302"
            fill="none"
          />
          <Circle cx="67.5203" cy="12.5" r="9" fill="#ffd97f" strokeWidth="7" stroke="#461302" />
        </>
      );
    },
  },
} satisfies Record<string, Illustration>;
