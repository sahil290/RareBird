export const Colors = {
  canvas: '#0c0c0c',
  primaryText: '#ffffff',
  secondaryText: 'rgba(255,255,255,0.40)', // 35-40%
  muted: 'rgba(255,255,255,0.25)', // 20-25%
  sectionLabel: 'rgba(255,255,255,0.20)',
  
  glass: {
    layer1: {
      fill: 'rgba(255,255,255,0.06)',
      border: 'rgba(255,255,255,0.13)',
    },
    layer2: {
      fill: 'rgba(255,255,255,0.04)',
      border: 'rgba(255,255,255,0.08)',
    },
    layer3: {
      fill: 'rgba(255,255,255,0.04)',
      border: 'rgba(255,255,255,0.10)',
    },
    recessed: {
      fill: 'rgba(255,255,255,0.03)',
      border: 'rgba(255,255,255,0.06)',
    },
  },
  
  active: {
    fill: '#ffffff',
    text: '#0c0c0c',
  },
  tabBar: {
    active: '#ffffff',
    inactive: 'rgba(255,255,255,0.20)',
  },
  accent: '#4488ff',
};

export const Typography = {
  logo: {
    fontSize: 14,
    fontWeight: '500' as const,
    letterSpacing: -0.3,
  },
  heroName: {
    fontSize: 15,
    fontWeight: '500' as const,
    letterSpacing: -0.3,
  },
  heroPrice: {
    fontSize: 22,
    fontWeight: '500' as const,
    letterSpacing: -0.5,
  },
  gridName: {
    fontSize: 12,
    fontWeight: '500' as const,
  },
  gridPrice: {
    fontSize: 14,
    fontWeight: '500' as const,
  },
  metadata: {
    fontSize: 11,
    fontWeight: '400' as const,
    opacity: 0.30,
  },
  marketAvg: {
    fontSize: 11,
    fontWeight: '400' as const,
    opacity: 0.25,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '400' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: 1.2, // 0.12em
    opacity: 0.20,
  },
  filterChip: {
    fontSize: 10,
    fontWeight: '400' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.6, // 0.06em
  },
  tabLabel: {
    fontSize: 9,
    fontWeight: '400' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8, // 0.08em
  }
};

export const Radius = {
  pill: 22,
  chip: 20,
  hero: 20,
  card: 16,
  grid: 14,
  list: 12,
};

export const Spacing = {
  screen: 20,
  gridGap: 9,
  chipGap: 7,
};
