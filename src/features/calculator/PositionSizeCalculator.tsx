import React, { useState, useEffect, useMemo } from 'react';
import { PairOption } from '../../types/pair';
import { calculatePositionSize } from '../../utils/calculator';
import { formatMoney } from '../../utils/formatters';
import { useFxRate } from '../../hooks/useFxRate';
import { Calculator, ArrowRight, Layers, Sparkles, RefreshCw } from 'lucide-react';
import { useAccounts } from '../../hooks/useAccounts';

interface PositionSizeCalculatorProps {
  pairOptions: PairOption[];
  onOpenPairModal: () => void;
  onUseCalculatedLot?: (calcData: {
    symbol: string;
    lot: number;
    units: number;
    entry: number;
    stopLoss: number;
  }) => void;
}

export const PositionSizeCalculator: React.FC<PositionSizeCalculatorProps> = ({
  pairOptions,
  onOpenPairModal,
  onUseCalculatedLot,
}) => {
  const { activeAccount } = useAccounts();
  const [balance, setBalance] = useState<string>(() => String(activeAccount?.balance || 10000));
  const [riskPercent, setRiskPercent] = useState<string>(() => String(activeAccount?.riskPercent || 1));
  const [symbol, setSymbol] = useState<string>('EURUSD');
  const [entry, setEntry] = useState<string>('');
  const [stopLoss, setStopLoss] = useState<string>('');
  const [stopLossPips, setStopLossPips] = useState<string>('');
  const [xauPipMode, setXauPipMode] = useState<'0.1' | '0.01'>('0.1');
  const today = useMemo(() => {
    const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    return now.toISOString().slice(0, 10);
  }, []);
  const fxRate = useFxRate(symbol, today, activeAccount?.currency || 'USD');

  useEffect(() => {
    if (!activeAccount) return;
    setBalance(String(activeAccount.balance));
    setRiskPercent(String(activeAccount.riskPercent));
  }, [activeAccount]);

  // Selected pair object
  const selectedPair = useMemo(() => {
    return pairOptions.find((p) => p.symbol === symbol) || pairOptions[0];
  }, [pairOptions, symbol]);

  const isXau = symbol.toUpperCase().startsWith('XAU');
  const effectivePipSize = isXau ? Number(xauPipMode) : selectedPair?.pipSize;

  // Position calculation
  const result = useMemo(() => {
    return calculatePositionSize({
      accountBalance: Number(balance) || 0,
      riskPercent: Number(riskPercent) || 0,
      symbol,
      entry: Number(entry) || undefined,
      stopLoss: Number(stopLoss) || undefined,
      stopLossPips: Number(stopLossPips) || undefined,
      conversionRate: fxRate.rate,
      accountCurrency: activeAccount?.currency || 'USD',
      customPipSize: effectivePipSize,
      customContractSize: selectedPair?.contractSize,
    });
  }, [balance, riskPercent, symbol, entry, stopLoss, stopLossPips, fxRate.rate, activeAccount?.currency, effectivePipSize, selectedPair]);

  // If entry & stopLoss change, update pips using effectivePipSize
  useEffect(() => {
    const numEntry = Number(entry);
    const numSL = Number(stopLoss);
    if (numEntry > 0 && numSL > 0 && effectivePipSize) {
      const pips = Math.abs(numEntry - numSL) / effectivePipSize;
      setStopLossPips(pips.toFixed(2).replace(/\.?0+$/, ''));
    }
  }, [entry, stopLoss, effectivePipSize]);

  const handleSymbolChange = (nextSymbol: string) => {
    setSymbol(nextSymbol);
    setEntry('');
    setStopLoss('');
    setStopLossPips('');
  };

  const handleStopLossPipsChange = (value: string) => {
    setStopLossPips(value);
    if (entry || stopLoss) {
      setEntry('');
      setStopLoss('');
    }
  };

  const handleUseSize = () => {
    if (onUseCalculatedLot && !result.conversionMissing && !fxRate.loading) {
      onUseCalculatedLot({
        symbol,
        lot: result.lot,
        units: result.units,
        entry: Number(entry) || 0,
        stopLoss: Number(stopLoss) || 0,
      });
    }
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 shadow-sm space-y-5">
      <div className="flex flex-col gap-3 border-b border-line pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-accent-soft text-accent">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-text tracking-tight">Tính Lot theo Pip Value</h3>
            <p className="text-xs text-muted">
              Quản lý vốn chuẩn xác theo Pip Value thực tế từng cặp Forex, Kim loại và Crypto
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPairModal}
          className="flex w-full items-center justify-center gap-1 rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs text-accent hover:underline sm:w-auto sm:py-1.5"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>+ Quản lý Cặp</span>
        </button>
      </div>

      {/* Inputs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-[11px] font-semibold text-muted mb-1">Số dư Tài khoản ($ Balance)</label>
          <input
            type="number"
            step="any"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            placeholder="10000"
            className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text font-mono outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-muted mb-1">Rủi ro mong muốn (% Risk)</label>
          <input
            type="number"
            step="any"
            value={riskPercent}
            onChange={(e) => setRiskPercent(e.target.value)}
            placeholder="1.0"
            className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text font-mono outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-muted mb-1">Cặp giao dịch</label>
          <select
            value={symbol}
            onChange={(e) => handleSymbolChange(e.target.value)}
            className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text outline-none font-semibold"
          >
            {pairOptions.map((opt) => (
              <option key={opt.symbol} value={opt.symbol}>
                {opt.displayName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-muted mb-1">
            Stop Loss ({isXau ? `Số Pips · 1 pip = ${xauPipMode}` : 'Số Pips'})
          </label>
          <input
            type="number"
            step="any"
            value={stopLossPips}
            onChange={(e) => handleStopLossPipsChange(e.target.value)}
            placeholder={isXau ? (xauPipMode === '0.1' ? 'VD: 50 (= $5)' : 'VD: 500 (= $5)') : 'VD: 30'}
            className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text font-mono outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-muted mb-1">Giá Entry (Giá vào)</label>
          <input
            type="number"
            step="any"
            value={entry}
            onChange={(e) => setEntry(e.target.value)}
            placeholder={isXau ? 'VD: 2650.00' : 'Tùy chọn: 1.0850'}
            className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text font-mono outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-muted mb-1">Giá Stop Loss</label>
          <input
            type="number"
            step="any"
            value={stopLoss}
            onChange={(e) => setStopLoss(e.target.value)}
            placeholder={isXau ? 'VD: 2645.00' : 'Tùy chọn: 1.0820'}
            className="w-full bg-bg-soft border border-line focus:border-accent rounded-lg px-3 py-2 text-xs text-text font-mono outline-none"
          />
        </div>

        {isXau && (
          <div className="col-span-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-3 rounded-xl border border-line bg-surface-2/50">
            <div>
              <span className="text-[11px] font-semibold text-text block">Quy ước Pip cho Vàng (XAU/USD)</span>
              <span className="text-[10px] text-muted">
                Chọn theo sàn của bạn: 0.1 ($10/pip/lot) hoặc 0.01 theo MT4/MT5 Point ($1/pip/lot). Nếu nhập Entry & SL thì kết quả luôn khớp tuyệt đối theo khoảng giá ($).
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setXauPipMode('0.1')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                  xauPipMode === '0.1'
                    ? 'bg-accent text-bg'
                    : 'bg-bg-soft text-muted hover:text-text border border-line'
                }`}
              >
                1 pip = 0.1 ($10)
              </button>
              <button
                type="button"
                onClick={() => setXauPipMode('0.01')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                  xauPipMode === '0.01'
                    ? 'bg-accent text-bg'
                    : 'bg-bg-soft text-muted hover:text-text border border-line'
                }`}
              >
                1 pip = 0.01 ($1)
              </button>
            </div>
          </div>
        )}

        {/* Automatic conversion status */}
        {result.needsConversion && (
          <div className={`col-span-full flex items-center justify-between gap-3 p-3.5 rounded-xl border ${
            fxRate.error ? 'bg-loss/5 border-loss/40' : 'bg-surface-2/60 border-line'
          }`}>
            <div>
              <span className="block text-[11px] font-semibold text-accent mb-1">
                Tỷ giá tự động: {fxRate.quoteCurrency} → {activeAccount?.currency || 'USD'}
              </span>
              <p className={`text-[10px] ${fxRate.error ? 'text-loss' : 'text-muted'}`}>
                {fxRate.loading
                  ? 'Đang lấy tỷ giá mới nhất...'
                  : fxRate.error
                    ? `Không thể lấy tỷ giá: ${fxRate.error}`
                    : `1 ${fxRate.quoteCurrency} = ${fxRate.rate?.toFixed(6)} ${activeAccount?.currency || 'USD'} · Frankfurter (${fxRate.rateDate})`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fxRate.refresh()}
              disabled={fxRate.loading}
              className="shrink-0 flex items-center gap-1 rounded border border-line px-2 py-1 text-[10px] text-muted hover:text-text disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${fxRate.loading ? 'animate-spin' : ''}`} />
              Thử lại
            </button>
          </div>
        )}
      </div>

      {/* Output Results Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 bg-bg-soft p-4 rounded-xl border border-line-strong">
        <div>
          <span className="text-[10px] uppercase font-bold text-muted block">Số tiền Rủi ro</span>
          <strong className="text-xl font-mono font-bold text-text block mt-1">
            {formatMoney(result.riskMoney, false, activeAccount?.currency)}
          </strong>
        </div>

        <div>
          <span className="text-[10px] uppercase font-bold text-muted block">Khoảng cách SL</span>
          <strong className="text-xl font-mono font-bold text-text block mt-1">
            {result.stopLossPips} pips
          </strong>
          {isXau && result.stopLossPriceDistance > 0 && (
            <span className="text-[10px] text-muted block mt-0.5">
              (Biên độ giá: ${result.stopLossPriceDistance.toFixed(2)})
            </span>
          )}
        </div>

        <div>
          <span className="text-[10px] uppercase font-bold text-muted block">Pip Value / Lot</span>
          <strong className="text-xl font-mono font-bold text-text block mt-1">
            {result.pipValuePerLotUSD > 0 ? formatMoney(result.pipValuePerLotUSD, false, activeAccount?.currency) : '—'}
          </strong>
        </div>

        <div className="bg-accent-soft/30 p-2.5 rounded-lg border border-accent/30">
          <span className="text-[10px] uppercase font-bold text-accent block">Khối lượng Đề xuất</span>
          <strong className="text-2xl font-mono font-black text-accent block mt-0.5">
            {fxRate.loading ? '...' : `${result.lot} Lot`}
          </strong>
          <span className="text-[10px] text-muted block mt-0.5">({result.units.toLocaleString()} units)</span>
        </div>
      </div>

      {/* Explanation formula */}
      <div className="text-[11px] text-muted-2 leading-relaxed bg-surface-2/30 p-3 rounded-lg border border-line/50">
        <strong className="text-text">Công thức chuẩn: </strong>
        <code>Lot = Risk $ ÷ (SL Pips × Pip Value/Lot)</code>.
        {result.meta.type === 'forex' && ' Với Forex chuẩn: 1 pip = 0.0001 (JPY = 0.01), 1 Lot = 100,000 đơn vị tiền tệ.'}
        {result.meta.type === 'xau' && ` Với Vàng (XAUUSD): 1 Lot = 100 oz. Quy ước hiện tại: 1 pip = ${xauPipMode} (~$${xauPipMode === '0.1' ? '10' : '1'}/pip/lot).`}
        {result.meta.type === 'btc' && ' Với Bitcoin (BTCUSDT): 1 pip = 1.0, 1 Lot = 1 BTC.'}
      </div>

      {/* Use size button */}
      {onUseCalculatedLot && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleUseSize}
            disabled={fxRate.loading || result.conversionMissing || result.lot <= 0}
            className="flex w-full items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-bg font-bold py-2.5 px-5 rounded-lg text-xs shadow-md transition-all disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Sparkles className="w-4 h-4" />
            <span>Dùng Khối lượng này cho Giao dịch</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
