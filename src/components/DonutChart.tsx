import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, G } from 'react-native-svg';
import { Colors, Typography } from '../constants/theme';

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
}

interface Props {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  centerText?: string;
  centerSubText?: string;
}

const GAP_DEG = 3;
const TO_RAD = Math.PI / 180;

function polarToCart(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg - 90) * TO_RAD; // -90 so 0° = top
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function arcPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startDeg: number,
  endDeg: number
): string {
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  const o1 = polarToCart(cx, cy, outerR, startDeg);
  const o2 = polarToCart(cx, cy, outerR, endDeg);
  const i2 = polarToCart(cx, cy, innerR, endDeg);
  const i1 = polarToCart(cx, cy, innerR, startDeg);
  return [
    `M ${o1.x} ${o1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${o2.x} ${o2.y}`,
    `L ${i2.x} ${i2.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${i1.x} ${i1.y}`,
    'Z',
  ].join(' ');
}

export function DonutChart({
  slices,
  size = 220,
  thickness = 40,
  centerText,
  centerSubText,
}: Props) {
  if (!slices.length) return null;

  const cx = size / 2;
  const cy = size / 2;
  const outerR = size / 2 - 2;
  const innerR = outerR - thickness;

  const total = slices.reduce((s, sl) => s + sl.value, 0);
  if (total <= 0) return null;

  // Build angle ranges with gaps
  const totalGap = GAP_DEG * slices.length;
  const availableDeg = 360 - totalGap;
  let cursor = 0;

  const segments = slices.map(sl => {
    const sweep = (sl.value / total) * availableDeg;
    const start = cursor;
    cursor += sweep + GAP_DEG;
    return { ...sl, start, end: start + sweep };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G>
          {segments.map(seg => (
            <Path
              key={seg.id}
              d={arcPath(cx, cy, outerR, innerR, seg.start, seg.end)}
              fill={seg.color}
            />
          ))}
          {/* Empty track ring */}
          <Path
            d={arcPath(cx, cy, outerR, innerR, 0, 359.99)}
            fill={Colors.surfaceLighter}
          />
          {/* Re-draw segments on top of the track */}
          {segments.map(seg => (
            <Path
              key={`top-${seg.id}`}
              d={arcPath(cx, cy, outerR, innerR, seg.start, seg.end)}
              fill={seg.color}
            />
          ))}
        </G>
      </Svg>
      {/* Center label */}
      <View
        style={{
          position: 'absolute',
          top: 0, left: 0,
          width: size, height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {centerText != null && (
          <Text style={[Typography.h4, { color: Colors.text, textAlign: 'center' }]}>
            {centerText}
          </Text>
        )}
        {centerSubText != null && (
          <Text style={[Typography.caption, { color: Colors.textSecondary, textAlign: 'center' }]}>
            {centerSubText}
          </Text>
        )}
      </View>
    </View>
  );
}
