export interface PricingScenario {
  pieces: number;
  costPerPiece: number;
  highlighted: boolean;
}

export interface PricingCompositionCategory {
  name: string;
  total: number;
}

export interface PricingCompositionGroup {
  key: string;
  name: string;
  total: number;
  categories: PricingCompositionCategory[];
}
