/**
 * Henry Wordmark Logo Component
 * SVG logo rendered as React Native component
 */

import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../constants';

interface HenryWordmarkProps {
  height?: number;
  color?: string;
}

export function HenryWordmark({ 
  height = 32, 
  color = Colors.primary 
}: HenryWordmarkProps) {
  // Maintain aspect ratio (original viewBox is 432 x 96)
  const aspectRatio = 432 / 96;
  const width = height * aspectRatio;

  return (
    <View style={{ width, height }}>
      <Svg
        width={width}
        height={height}
        viewBox="0 0 432 96"
        fill="none"
      >
        <Path
          d="M54 0H36V42H18V0H0V96H18V54H36V96H54V0Z"
          fill={color}
        />
        <Path
          d="M126 84H90V54H120V42H90V12H126V0H72V96H126V84Z"
          fill={color}
        />
        <Path
          d="M198 96H216V0H198V42L162 0H144V96H162V54L198 96Z"
          fill={color}
        />
        <Path
          d="M288 42C288 27.66 276.18 12 258 12V0C283.26 0 306 20.64 306 42V96H288V54H258V42H288Z"
          fill={color}
        />
        <Path
          d="M378 96L348 54V96H330V0H348V42L378 0H402L366 48L402 96H378Z"
          fill={color}
        />
        <Path
          d="M432 0H414V42L378 0H360V12L414 72V96H432V0Z"
          fill={color}
        />
      </Svg>
    </View>
  );
}

