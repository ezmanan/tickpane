import type { AssetClass, CryptoSector, MarketSymbol } from '../types/market';

export const DEFAULT_SYMBOLS: MarketSymbol[] = [
  // === Cryptocurrency (96 verified live Binance Spot USDT pairs — REST + WebSocket) ===
  // Majors & Layer 1
  { tvSymbol: 'BINANCE:BTCUSDT', display: 'BTC/USDT', name: 'Bitcoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'BTCUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:ETHUSDT', display: 'ETH/USDT', name: 'Ethereum / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'ETHUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:SOLUSDT', display: 'SOL/USDT', name: 'Solana / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'SOLUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:BNBUSDT', display: 'BNB/USDT', name: 'BNB / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'BNBUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:XRPUSDT', display: 'XRP/USDT', name: 'XRP / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'XRPUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:ADAUSDT', display: 'ADA/USDT', name: 'Cardano / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'ADAUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:AVAXUSDT', display: 'AVAX/USDT', name: 'Avalanche / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'AVAXUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:LINKUSDT', display: 'LINK/USDT', name: 'Chainlink / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'LINKUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:DOGEUSDT', display: 'DOGE/USDT', name: 'Dogecoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'DOGEUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:SUIUSDT', display: 'SUI/USDT', name: 'Sui / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'SUIUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:TRXUSDT', display: 'TRX/USDT', name: 'TRON / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'TRXUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:TONUSDT', display: 'TON/USDT', name: 'Toncoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'TONUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:DOTUSDT', display: 'DOT/USDT', name: 'Polkadot / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'DOTUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:LTCUSDT', display: 'LTC/USDT', name: 'Litecoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'LTCUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:BCHUSDT', display: 'BCH/USDT', name: 'Bitcoin Cash / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'BCHUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:XLMUSDT', display: 'XLM/USDT', name: 'Stellar / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'XLMUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:ATOMUSDT', display: 'ATOM/USDT', name: 'Cosmos / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'ATOMUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:NEARUSDT', display: 'NEAR/USDT', name: 'NEAR Protocol / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'NEARUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:APTUSDT', display: 'APT/USDT', name: 'Aptos / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'APTUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:HBARUSDT', display: 'HBAR/USDT', name: 'Hedera / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'HBARUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:ALGOUSDT', display: 'ALGO/USDT', name: 'Algorand / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'ALGOUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:ICPUSDT', display: 'ICP/USDT', name: 'Internet Computer / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'ICPUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:VETUSDT', display: 'VET/USDT', name: 'VeChain / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'VETUSDT', quote: 'USDT', decimals: 6 },
  { tvSymbol: 'BINANCE:FTMUSDT', display: 'FTM/USDT', name: 'Fantom / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'FTMUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:SEIUSDT', display: 'SEI/USDT', name: 'Sei / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'SEIUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:TIAUSDT', display: 'TIA/USDT', name: 'Celestia / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'TIAUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:EGLDUSDT', display: 'EGLD/USDT', name: 'MultiversX / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'EGLDUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:ETCUSDT', display: 'ETC/USDT', name: 'Ethereum Classic / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'ETCUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:FLOWUSDT', display: 'FLOW/USDT', name: 'Flow / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'FLOWUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:MINAUSDT', display: 'MINA/USDT', name: 'Mina / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'MINAUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:KAVAUSDT', display: 'KAVA/USDT', name: 'Kava / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'KAVAUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:ZILUSDT', display: 'ZIL/USDT', name: 'Zilliqa / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'ZILUSDT', quote: 'USDT', decimals: 6 },
  { tvSymbol: 'BINANCE:IOTAUSDT', display: 'IOTA/USDT', name: 'IOTA / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'IOTAUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:QTUMUSDT', display: 'QTUM/USDT', name: 'Qtum / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L1', binanceSymbol: 'QTUMUSDT', quote: 'USDT', decimals: 3 },
  // Layer 2 & Interop
  { tvSymbol: 'BINANCE:ARBUSDT', display: 'ARB/USDT', name: 'Arbitrum / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L2', binanceSymbol: 'ARBUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:OPUSDT', display: 'OP/USDT', name: 'Optimism / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L2', binanceSymbol: 'OPUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:STRKUSDT', display: 'STRK/USDT', name: 'Starknet / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L2', binanceSymbol: 'STRKUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:ZKUSDT', display: 'ZK/USDT', name: 'ZKsync / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L2', binanceSymbol: 'ZKUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:POLUSDT', display: 'POL/USDT', name: 'Polygon Ecosystem / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L2', binanceSymbol: 'POLUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:STXUSDT', display: 'STX/USDT', name: 'Stacks / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L2', binanceSymbol: 'STXUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:IMXUSDT', display: 'IMX/USDT', name: 'Immutable / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L2', binanceSymbol: 'IMXUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:ZROUSDT', display: 'ZRO/USDT', name: 'LayerZero / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L2', binanceSymbol: 'ZROUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:QNTUSDT', display: 'QNT/USDT', name: 'Quant / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'L2', binanceSymbol: 'QNTUSDT', quote: 'USDT', decimals: 2 },
  // DeFi, Staking & RWA
  { tvSymbol: 'BINANCE:INJUSDT', display: 'INJ/USDT', name: 'Injective / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'INJUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:UNIUSDT', display: 'UNI/USDT', name: 'Uniswap / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'UNIUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:AAVEUSDT', display: 'AAVE/USDT', name: 'Aave / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'AAVEUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:MKRUSDT', display: 'MKR/USDT', name: 'Maker / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'MKRUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:ENAUSDT', display: 'ENA/USDT', name: 'Ethena / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'ENAUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:EIGENUSDT', display: 'EIGEN/USDT', name: 'EigenLayer / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'EIGENUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:ONDOUSDT', display: 'ONDO/USDT', name: 'Ondo Finance / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'ONDOUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:OMUSDT', display: 'OM/USDT', name: 'MANTRA / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'OMUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:PENDLEUSDT', display: 'PENDLE/USDT', name: 'Pendle / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'PENDLEUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:LDOUSDT', display: 'LDO/USDT', name: 'Lido DAO / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'LDOUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:CRVUSDT', display: 'CRV/USDT', name: 'Curve DAO / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'CRVUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:SNXUSDT', display: 'SNX/USDT', name: 'Synthetix / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'SNXUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:COMPUSDT', display: 'COMP/USDT', name: 'Compound / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'COMPUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:SUSHIUSDT', display: 'SUSHI/USDT', name: 'SushiSwap / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'SUSHIUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:1INCHUSDT', display: '1INCH/USDT', name: '1inch / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: '1INCHUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:CAKEUSDT', display: 'CAKE/USDT', name: 'PancakeSwap / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'CAKEUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:RUNEUSDT', display: 'RUNE/USDT', name: 'THORChain / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'RUNEUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:DYDXUSDT', display: 'DYDX/USDT', name: 'dYdX / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'DYDXUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:GMXUSDT', display: 'GMX/USDT', name: 'GMX / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'GMXUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:JUPUSDT', display: 'JUP/USDT', name: 'Jupiter / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'JUPUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:JTOUSDT', display: 'JTO/USDT', name: 'Jito / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'JTOUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:RAYUSDT', display: 'RAY/USDT', name: 'Raydium / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'RAYUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:PYTHUSDT', display: 'PYTH/USDT', name: 'Pyth Network / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'DeFi', binanceSymbol: 'PYTHUSDT', quote: 'USDT', decimals: 5 },
  // AI, Storage & Infra
  { tvSymbol: 'BINANCE:TAOUSDT', display: 'TAO/USDT', name: 'Bittensor / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'TAOUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:RENDERUSDT', display: 'RENDER/USDT', name: 'Render / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'RENDERUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:FETUSDT', display: 'FET/USDT', name: 'Artificial Superintelligence / USDT', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'FETUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:WLDUSDT', display: 'WLD/USDT', name: 'Worldcoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'WLDUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:VIRTUALUSDT', display: 'VIRTUAL/USDT', name: 'Virtuals Protocol / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'VIRTUALUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:ARKMUSDT', display: 'ARKM/USDT', name: 'Arkham / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'ARKMUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:GRTUSDT', display: 'GRT/USDT', name: 'The Graph / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'GRTUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:FILUSDT', display: 'FIL/USDT', name: 'Filecoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'FILUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:ARUSDT', display: 'AR/USDT', name: 'Arweave / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'ARUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:ENSUSDT', display: 'ENS/USDT', name: 'Ethereum Name Service / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'ENSUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:THETAUSDT', display: 'THETA/USDT', name: 'Theta Network / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'AI', binanceSymbol: 'THETAUSDT', quote: 'USDT', decimals: 4 },
  // Gaming, Metaverse & Fan
  { tvSymbol: 'BINANCE:GALAUSDT', display: 'GALA/USDT', name: 'Gala / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Gaming', binanceSymbol: 'GALAUSDT', quote: 'USDT', decimals: 6 },
  { tvSymbol: 'BINANCE:SANDUSDT', display: 'SAND/USDT', name: 'The Sandbox / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Gaming', binanceSymbol: 'SANDUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:MANAUSDT', display: 'MANA/USDT', name: 'Decentraland / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Gaming', binanceSymbol: 'MANAUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:AXSUSDT', display: 'AXS/USDT', name: 'Axie Infinity / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Gaming', binanceSymbol: 'AXSUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:BEAMXUSDT', display: 'BEAMX/USDT', name: 'Beam / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Gaming', binanceSymbol: 'BEAMXUSDT', quote: 'USDT', decimals: 6 },
  { tvSymbol: 'BINANCE:NOTUSDT', display: 'NOT/USDT', name: 'Notcoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Gaming', binanceSymbol: 'NOTUSDT', quote: 'USDT', decimals: 6 },
  { tvSymbol: 'BINANCE:CHZUSDT', display: 'CHZ/USDT', name: 'Chiliz / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Gaming', binanceSymbol: 'CHZUSDT', quote: 'USDT', decimals: 5 },
  // Meme Coins
  { tvSymbol: 'BINANCE:SHIBUSDT', display: 'SHIB/USDT', name: 'Shiba Inu / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'SHIBUSDT', quote: 'USDT', decimals: 8 },
  { tvSymbol: 'BINANCE:PEPEUSDT', display: 'PEPE/USDT', name: 'Pepe / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'PEPEUSDT', quote: 'USDT', decimals: 8 },
  { tvSymbol: 'BINANCE:WIFUSDT', display: 'WIF/USDT', name: 'dogwifhat / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'WIFUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:BONKUSDT', display: 'BONK/USDT', name: 'Bonk / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'BONKUSDT', quote: 'USDT', decimals: 8 },
  { tvSymbol: 'BINANCE:FLOKIUSDT', display: 'FLOKI/USDT', name: 'FLOKI / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'FLOKIUSDT', quote: 'USDT', decimals: 8 },
  { tvSymbol: 'BINANCE:PENGUUSDT', display: 'PENGU/USDT', name: 'Pudgy Penguins / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'PENGUUSDT', quote: 'USDT', decimals: 6 },
  { tvSymbol: 'BINANCE:TRUMPUSDT', display: 'TRUMP/USDT', name: 'OFFICIAL TRUMP / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'TRUMPUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:MEMEUSDT', display: 'MEME/USDT', name: 'Memecoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'MEMEUSDT', quote: 'USDT', decimals: 6 },
  { tvSymbol: 'BINANCE:NEIROUSDT', display: 'NEIRO/USDT', name: 'Neiro / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'NEIROUSDT', quote: 'USDT', decimals: 8 },
  { tvSymbol: 'BINANCE:BOMEUSDT', display: 'BOME/USDT', name: 'BOOK OF MEME / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Meme', binanceSymbol: 'BOMEUSDT', quote: 'USDT', decimals: 7 },
  // Tokenized Gold
  { tvSymbol: 'BINANCE:PAXGUSDT', display: 'PAXG/USDT', name: 'PAX Gold / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Gold', binanceSymbol: 'PAXGUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:XAUTUSDT', display: 'XAUT/USDT', name: 'Tether Gold / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', sector: 'Gold', binanceSymbol: 'XAUTUSDT', quote: 'USDT', decimals: 2 },

  // === Equities (18 major US stocks — live inside TradingView widget) ===
  { tvSymbol: 'NASDAQ:AAPL', display: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:NVDA', display: 'NVDA', name: 'NVIDIA Corporation', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:MSFT', display: 'MSFT', name: 'Microsoft Corporation', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:TSLA', display: 'TSLA', name: 'Tesla, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:AMZN', display: 'AMZN', name: 'Amazon.com, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:META', display: 'META', name: 'Meta Platforms, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:GOOGL', display: 'GOOGL', name: 'Alphabet Inc. (Class A)', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:NFLX', display: 'NFLX', name: 'Netflix, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:AMD', display: 'AMD', name: 'Advanced Micro Devices, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:AVGO', display: 'AVGO', name: 'Broadcom Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:PLTR', display: 'PLTR', name: 'Palantir Technologies Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:COIN', display: 'COIN', name: 'Coinbase Global, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:MSTR', display: 'MSTR', name: 'Strategy (MicroStrategy)', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:JPM', display: 'JPM', name: 'JPMorgan Chase & Co.', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:V', display: 'V', name: 'Visa Inc.', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:MA', display: 'MA', name: 'Mastercard Incorporated', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:BRK.B', display: 'BRK.B', name: 'Berkshire Hathaway (Class B)', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:XOM', display: 'XOM', name: 'Exxon Mobil Corporation', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },

  // === Forex (14 major & cross currency pairs — live inside TradingView widget) ===
  { tvSymbol: 'FX:EURUSD', display: 'EUR/USD', name: 'Euro / U.S. Dollar', exchange: 'FX', assetClass: 'forex', quote: 'USD', decimals: 5 },
  { tvSymbol: 'FX:GBPUSD', display: 'GBP/USD', name: 'British Pound / U.S. Dollar', exchange: 'FX', assetClass: 'forex', quote: 'USD', decimals: 5 },
  { tvSymbol: 'FX:USDJPY', display: 'USD/JPY', name: 'U.S. Dollar / Japanese Yen', exchange: 'FX', assetClass: 'forex', quote: 'JPY', decimals: 3 },
  { tvSymbol: 'FX:USDCHF', display: 'USD/CHF', name: 'U.S. Dollar / Swiss Franc', exchange: 'FX', assetClass: 'forex', quote: 'CHF', decimals: 5 },
  { tvSymbol: 'FX:AUDUSD', display: 'AUD/USD', name: 'Australian Dollar / U.S. Dollar', exchange: 'FX', assetClass: 'forex', quote: 'USD', decimals: 5 },
  { tvSymbol: 'FX:USDCAD', display: 'USD/CAD', name: 'U.S. Dollar / Canadian Dollar', exchange: 'FX', assetClass: 'forex', quote: 'CAD', decimals: 5 },
  { tvSymbol: 'FX:NZDUSD', display: 'NZD/USD', name: 'New Zealand Dollar / U.S. Dollar', exchange: 'FX', assetClass: 'forex', quote: 'USD', decimals: 5 },
  { tvSymbol: 'FX:EURGBP', display: 'EUR/GBP', name: 'Euro / British Pound', exchange: 'FX', assetClass: 'forex', quote: 'GBP', decimals: 5 },
  { tvSymbol: 'FX:EURJPY', display: 'EUR/JPY', name: 'Euro / Japanese Yen', exchange: 'FX', assetClass: 'forex', quote: 'JPY', decimals: 3 },
  { tvSymbol: 'FX:GBPJPY', display: 'GBP/JPY', name: 'British Pound / Japanese Yen', exchange: 'FX', assetClass: 'forex', quote: 'JPY', decimals: 3 },
  { tvSymbol: 'FX:AUDJPY', display: 'AUD/JPY', name: 'Australian Dollar / Japanese Yen', exchange: 'FX', assetClass: 'forex', quote: 'JPY', decimals: 3 },
  { tvSymbol: 'FX:EURCHF', display: 'EUR/CHF', name: 'Euro / Swiss Franc', exchange: 'FX', assetClass: 'forex', quote: 'CHF', decimals: 5 },
  { tvSymbol: 'FX:EURAUD', display: 'EUR/AUD', name: 'Euro / Australian Dollar', exchange: 'FX', assetClass: 'forex', quote: 'AUD', decimals: 5 },
  { tvSymbol: 'FX:GBPCHF', display: 'GBP/CHF', name: 'British Pound / Swiss Franc', exchange: 'FX', assetClass: 'forex', quote: 'CHF', decimals: 5 },

  // === Indices & Benchmark ETFs (10 global benchmarks) ===
  { tvSymbol: 'AMEX:SPY', display: 'SPY', name: 'SPDR S&P 500 ETF Trust', exchange: 'AMEX', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:QQQ', display: 'QQQ', name: 'Invesco QQQ Trust (Nasdaq-100)', exchange: 'NASDAQ', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'AMEX:DIA', display: 'DIA', name: 'SPDR Dow Jones Industrial ETF', exchange: 'AMEX', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'AMEX:IWM', display: 'IWM', name: 'iShares Russell 2000 ETF', exchange: 'AMEX', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'SP:SPX', display: 'SPX', name: 'S&P 500 Index', exchange: 'SP', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:NDX', display: 'NDX', name: 'Nasdaq-100 Index', exchange: 'NASDAQ', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'DJ:DJI', display: 'DJI', name: 'Dow Jones Industrial Average', exchange: 'DJ', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:DXY', display: 'DXY', name: 'U.S. Dollar Index', exchange: 'TVC', assetClass: 'indices', quote: 'USD', decimals: 3 },
  { tvSymbol: 'TVC:VIX', display: 'VIX', name: 'CBOE Volatility Index', exchange: 'TVC', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:NI225', display: 'NI225', name: 'Nikkei 225 Index', exchange: 'TVC', assetClass: 'indices', quote: 'JPY', decimals: 2 },

  // === Macro & Commodities (10 major metals, energy, and rates) ===
  { tvSymbol: 'TVC:GOLD', display: 'XAU/USD', name: 'Gold Spot', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:SILVER', display: 'XAG/USD', name: 'Silver Spot', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 3 },
  { tvSymbol: 'TVC:USOIL', display: 'WTI OIL', name: 'Crude Oil WTI', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:UKOIL', display: 'BRENT', name: 'Crude Oil Brent', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:NATURALGAS', display: 'NATGAS', name: 'Natural Gas', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 3 },
  { tvSymbol: 'TVC:COPPER', display: 'COPPER', name: 'Copper Spot', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 3 },
  { tvSymbol: 'TVC:PLATINUM', display: 'XPT/USD', name: 'Platinum Spot', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:US10Y', display: 'US10Y', name: 'U.S. 10-Year Treasury Yield', exchange: 'TVC', assetClass: 'commodities', quote: '%', decimals: 3 },
  { tvSymbol: 'TVC:US02Y', display: 'US02Y', name: 'U.S. 2-Year Treasury Yield', exchange: 'TVC', assetClass: 'commodities', quote: '%', decimals: 3 },
  { tvSymbol: 'TVC:US30Y', display: 'US30Y', name: 'U.S. 30-Year Treasury Yield', exchange: 'TVC', assetClass: 'commodities', quote: '%', decimals: 3 },
];

export const DEFAULT_WATCHLIST: string[] = [
  'BINANCE:BTCUSDT',
  'BINANCE:ETHUSDT',
  'BINANCE:SOLUSDT',
  'BINANCE:BNBUSDT',
  'BINANCE:XRPUSDT',
  'BINANCE:LINKUSDT',
  'NASDAQ:NVDA',
  'NASDAQ:AAPL',
  'AMEX:SPY',
  'FX:EURUSD',
  'TVC:GOLD',
];

export const DEFAULT_FAVORITES: string[] = [
  'BINANCE:BTCUSDT',
  'BINANCE:ETHUSDT',
  'BINANCE:SOLUSDT',
];

export const ASSET_CLASS_LABELS: Record<AssetClass, string> = {
  crypto: 'Crypto',
  stocks: 'Stocks',
  forex: 'Forex',
  indices: 'Indices',
  commodities: 'Macro',
};

export const CRYPTO_SECTOR_LABELS: Record<CryptoSector, string> = {
  L1: 'Layer 1',
  L2: 'Layer 2',
  DeFi: 'DeFi & RWA',
  AI: 'AI & Infra',
  Gaming: 'Gaming',
  Meme: 'Memes',
  Gold: 'Gold',
};

const KNOWN_FX_PAIRS = new Set([
  'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD',
  'EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'EURCHF', 'EURAUD', 'GBPCHF',
  'CADJPY', 'CHFJPY', 'NZDJPY', 'GBPAUD', 'GBPCAD', 'EURCAD', 'AUDCAD',
]);

const KNOWN_COMMODITY_ALIASES: Record<string, { tvSymbol: string; display: string; name: string }> = {
  XAUUSD: { tvSymbol: 'TVC:GOLD', display: 'XAU/USD', name: 'Gold Spot' },
  GOLD: { tvSymbol: 'TVC:GOLD', display: 'XAU/USD', name: 'Gold Spot' },
  XAGUSD: { tvSymbol: 'TVC:SILVER', display: 'XAG/USD', name: 'Silver Spot' },
  SILVER: { tvSymbol: 'TVC:SILVER', display: 'XAG/USD', name: 'Silver Spot' },
  XPTUSD: { tvSymbol: 'TVC:PLATINUM', display: 'XPT/USD', name: 'Platinum Spot' },
  PLATINUM: { tvSymbol: 'TVC:PLATINUM', display: 'XPT/USD', name: 'Platinum Spot' },
  USOIL: { tvSymbol: 'TVC:USOIL', display: 'WTI OIL', name: 'Crude Oil WTI' },
  WTI: { tvSymbol: 'TVC:USOIL', display: 'WTI OIL', name: 'Crude Oil WTI' },
  UKOIL: { tvSymbol: 'TVC:UKOIL', display: 'BRENT', name: 'Crude Oil Brent' },
  BRENT: { tvSymbol: 'TVC:UKOIL', display: 'BRENT', name: 'Crude Oil Brent' },
  NATGAS: { tvSymbol: 'TVC:NATURALGAS', display: 'NATGAS', name: 'Natural Gas' },
  COPPER: { tvSymbol: 'TVC:COPPER', display: 'COPPER', name: 'Copper Spot' },
};

const KNOWN_INDEX_ALIASES: Record<string, { tvSymbol: string; display: string; name: string }> = {
  DXY: { tvSymbol: 'TVC:DXY', display: 'DXY', name: 'U.S. Dollar Index' },
  VIX: { tvSymbol: 'TVC:VIX', display: 'VIX', name: 'CBOE Volatility Index' },
  SPX: { tvSymbol: 'SP:SPX', display: 'SPX', name: 'S&P 500 Index' },
  NDX: { tvSymbol: 'NASDAQ:NDX', display: 'NDX', name: 'Nasdaq-100 Index' },
  DJI: { tvSymbol: 'DJ:DJI', display: 'DJI', name: 'Dow Jones Industrial Average' },
};

/** Parse a user-entered custom symbol like "BINANCE:WIFUSDT", "NASDAQ:INTC", "EURUSD", or "XAUUSD". */
export function parseCustomSymbol(raw: string): MarketSymbol | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned || cleaned.length > 32 || !/^[A-Z0-9._-]+(:[A-Z0-9._/-]+)?$/.test(cleaned)) {
    return null;
  }

  let exchange = 'BINANCE';
  let ticker = cleaned;

  if (cleaned.includes(':')) {
    const [ex, tk] = cleaned.split(':', 2);
    if (!ex || !tk) return null;
    exchange = ex;
    ticker = tk.replace('/', '');
  } else {
    ticker = cleaned.replace('/', '');
    const commAlias = KNOWN_COMMODITY_ALIASES[ticker];
    if (commAlias) {
      return {
        tvSymbol: commAlias.tvSymbol,
        display: commAlias.display,
        name: commAlias.name,
        exchange: 'TVC',
        assetClass: 'commodities',
        quote: 'USD',
        decimals: 2,
      };
    }
    const idxAlias = KNOWN_INDEX_ALIASES[ticker];
    if (idxAlias) {
      const [ex] = idxAlias.tvSymbol.split(':');
      return {
        tvSymbol: idxAlias.tvSymbol,
        display: idxAlias.display,
        name: idxAlias.name,
        exchange: ex,
        assetClass: 'indices',
        quote: 'USD',
        decimals: 2,
      };
    }
    if (KNOWN_FX_PAIRS.has(ticker)) {
      exchange = 'FX';
    } else if (!/(USDT|USDC|FDUSD|BTC|ETH)$/.test(ticker)) {
      exchange = 'NASDAQ';
    }
  }

  const tvSymbol = `${exchange}:${ticker}`;
  const isBinance = exchange === 'BINANCE' && /^[A-Z0-9]+(USDT|USDC|FDUSD|BTC|ETH|BNB)$/.test(ticker);
  const quoteMatch = ticker.match(/(USDT|USDC|FDUSD|USD|JPY|EUR|GBP|CHF|CAD|AUD|BTC|ETH)$/);
  const quote = quoteMatch ? quoteMatch[1] : 'USD';
  const base = quoteMatch && ticker.length > quote.length ? ticker.slice(0, -quote.length) : ticker;

  let assetClass: AssetClass = 'stocks';
  if (exchange === 'BINANCE' || exchange === 'COINBASE' || exchange === 'KRAKEN' || exchange === 'BYBIT' || exchange === 'CRYPTO') {
    assetClass = 'crypto';
  } else if (exchange === 'FX' || exchange === 'FX_IDC' || exchange === 'OANDA') {
    assetClass = 'forex';
  } else if (exchange === 'TVC' || exchange === 'COMEX' || exchange === 'NYMEX') {
    assetClass = 'commodities';
  } else if (exchange === 'SP' || exchange === 'DJ') {
    assetClass = 'indices';
  }

  const isMicroMeme = /^(PEPE|SHIB|BONK|FLOKI|BTTC|1000)/.test(base);

  return {
    tvSymbol,
    display: assetClass === 'crypto' || assetClass === 'forex' ? `${base}/${quote}` : ticker,
    name: `${exchange} · ${ticker}`,
    exchange,
    assetClass,
    binanceSymbol: isBinance ? ticker : undefined,
    quote,
    decimals: assetClass === 'forex' ? (quote === 'JPY' ? 3 : 5) : isMicroMeme ? 8 : 2,
    custom: true,
  };
}
