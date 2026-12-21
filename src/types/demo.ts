export type DemoSide = 'long' | 'short';
export type DemoOrderType = 'market' | 'limit';
export type DemoCloseReason = 'manual' | 'tp' | 'sl' | 'liq';

export interface DemoPosition {
  id: string;
  tvSymbol: string;
  display: string;
  decimals: number;
  side: DemoSide;
  qty: number;
  entryPrice: number;
  leverage: number;
  margin: number;
  stopLoss: number | null;
  takeProfit: number | null;
  openedAt: number;
}

export interface DemoOrder {
  id: string;
  tvSymbol: string;
  display: string;
  decimals: number;
  side: DemoSide;
  qty: number;
  limitPrice: number;
  leverage: number;
  reservedMargin: number;
  stopLoss: number | null;
  takeProfit: number | null;
  createdAt: number;
}

export interface DemoTradeRecord {
  id: string;
  tvSymbol: string;
  display: string;
  decimals: number;
  side: DemoSide;
  qty: number;
  entryPrice: number;
  exitPrice: number;
  leverage: number;
  margin: number;
  fee: number;
  pnl: number;
  roePct: number;
  reason: DemoCloseReason;
  openedAt: number;
  closedAt: number;
}

export interface DemoAccountState {
  version: number;
  enabled: boolean;
  startingBalance: number;
  cashBalance: number;
  feeRate: number;
  positions: DemoPosition[];
  orders: DemoOrder[];
  history: DemoTradeRecord[];
}

export interface DemoTradeEvent {
  id: string;
  tvSymbol: string;
  title: string;
  detail: string;
  tone: 'up' | 'down' | 'info';
  timestamp: number;
}
