import React from 'react';
import Svg, { Path, Defs, LinearGradient, Stop, G } from 'react-native-svg';

interface RareLogoProps {
  size?: number;
}

export const RareLogo: React.FC<RareLogoProps> = ({ size = 44 }) => {
  return (
    <Svg width={size} height={size * 0.8} viewBox="0 0 100 80">
      <Defs>
        <LinearGradient id="silver" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#D1D1D1" />
          <Stop offset="0.5" stopColor="#E6E6E6" />
          <Stop offset="1" stopColor="#A8A8A8" />
        </LinearGradient>
      </Defs>
      
      <G transform="translate(0, 0)">
        {/* Tail / Feathers (Black) */}
        <Path 
          d="M 10 40 L 30 25 L 35 40 L 30 55 Z" 
          fill="#000" 
        />
        
        {/* Wing Back (Grey/Silver) */}
        <Path 
          d="M 35 40 L 60 10 L 70 35 L 50 45 Z" 
          fill="url(#silver)" 
          opacity={0.7}
        />
        
        {/* Body (White/Primary) */}
        <Path 
          d="M 30 40 C 45 40, 60 50, 75 40 C 85 30, 95 35, 95 45 C 95 55, 80 65, 60 65 C 40 65, 30 55, 30 40 Z" 
          fill="#FFF" 
        />
        
        {/* Detail Wing (Front - Silver Line) */}
        <Path 
          d="M 50 45 L 80 20 L 85 40 L 65 50 Z" 
          fill="url(#silver)" 
        />
        
        {/* Eye/Beak (Tiny accent) */}
        <Path 
          d="M 90 42 L 98 45 L 90 48 Z" 
          fill="#000" 
        />
      </G>
    </Svg>
  );
};
