import React from 'react';
import { View, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';

interface SimpleLineChartProps {
  data: number[];
  height?: number;
  color?: string;
  strokeWidth?: number;
}

export const SimpleLineChart: React.FC<SimpleLineChartProps> = ({ 
  data, 
  height = 100, 
  color = '#44ff88',
  strokeWidth = 3
}) => {
  const horizontalPadding = 10;
  const verticalPadding = 20;
  const screenWidth = Dimensions.get('window').width - 80; // Default assuming some padding
  
  // Calculate points
  const max = Math.max(...data) || 1;
  const min = Math.min(...data) || 0;
  const range = max - min || 1;
  
  const points = data.length > 1 
    ? data.map((val, i) => {
        const x = horizontalPadding + (i * (screenWidth - 2 * horizontalPadding)) / (data.length - 1);
        const y = height - verticalPadding - ((val - min) * (height - 2 * verticalPadding)) / range;
        return { x, y };
      })
    : data.length === 1 
      ? [{ x: screenWidth / 2, y: height / 2 }] 
      : [];

  // Generate Path
  const d = points.reduce((acc, point, i) => {
    return i === 0 ? `M ${point.x} ${point.y}` : `${acc} L ${point.x} ${point.y}`;
  }, '');

  // Fill area path (closed)
  const fillD = points.length > 1 
    ? `${d} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`
    : '';

  return (
    <View style={{ height, width: '100%', overflow: 'hidden' }}>
      <Svg height={height} width="100%">
        <Defs>
          <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.2" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        
        {/* Shadow/Fill */}
        <Path d={fillD} fill="url(#grad)" />
        
        {/* Main Line */}
        <Path 
          d={d} 
          fill="none" 
          stroke={color} 
          strokeWidth={strokeWidth} 
          strokeLinecap="round" 
          strokeLinejoin="round"
        />
        
        {/* Data Points (End handle) */}
        <Circle 
          cx={points[points.length - 1].x} 
          cy={points[points.length - 1].y} 
          r={4} 
          fill={color} 
        />
        <Circle 
          cx={points[points.length - 1].x} 
          cy={points[points.length - 1].y} 
          r={8} 
          fill={color} 
          opacity={0.3}
        />
      </Svg>
    </View>
  );
};
