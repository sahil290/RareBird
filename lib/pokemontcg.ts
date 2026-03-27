const BASE_URL = 'https://api.pokemontcg.io/v2';

export interface Card {
  id: string;
  name: string;
  supertype: string;
  subtypes: string[];
  hp: string;
  types: string[];
  set: {
    id: string;
    name: string;
    series: string;
    printedTotal: number;
    total: number;
  };
  number: string;
  rarity: string;
  images: {
    small: string;
    large: string;
  };
  tcgplayer?: {
    url: string;
    updatedAt: string;
    prices?: {
      holofoil?: PriceData;
      reverseHolofoil?: PriceData;
      normal?: PriceData;
    };
  };
  cardmarket?: {
    url: string;
    updatedAt: string;
    prices: {
      averageSellPrice: number;
      lowPrice: number;
      trendPrice: number;
      reverseHoloTrend: number;
    };
  };
}

interface PriceData {
  low: number;
  mid: number;
  high: number;
  market: number;
  directLow: number;
}

export const pokemonTcgApi = {
  searchCards: async (query: string): Promise<Card[]> => {
    try {
      const response = await fetch(`${BASE_URL}/cards?q=${encodeURIComponent(query)}&pageSize=20`);
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error searching cards:', error);
      return [];
    }
  },

  getCardById: async (id: string): Promise<Card | null> => {
    try {
      const response = await fetch(`${BASE_URL}/cards/${id}`);
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error getting card by id:', error);
      return null;
    }
  },

  getMarketData: async (id: string) => {
    const card = await pokemonTcgApi.getCardById(id);
    if (!card) return null;

    return {
      tcgplayer: card.tcgplayer?.prices,
      cardmarket: card.cardmarket?.prices,
      marketAvg: card.tcgplayer?.prices?.holofoil?.market || 
                 card.tcgplayer?.prices?.normal?.market || 
                 card.cardmarket?.prices?.averageSellPrice || 0
    };
  }
};
