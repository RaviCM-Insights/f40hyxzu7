export interface CalcInputDef {
  key: string;
  label: string;
  unit?: string;
  step?: string;
  min?: number;
  max?: number;
  defaultValue: number;
}

export interface CalcResult {
  primaryLabel: string;
  primaryValue: string;
  secondaryMetrics?: { label: string; value: string }[];
  steps: string[];
  interpretation: string;
  assumptionNote: string;
}

export interface MathCalculatorDef {
  id: string;
  name: string;
  category: "Sizing & Costs" | "Performance & Edge" | "Growth & Ruin";
  formulaDisplay: string;
  variables: { symbol: string; meaning: string }[];
  workedExample: string;
  inputs: CalcInputDef[];
  compute: (values: Record<string, number>) => CalcResult;
}

function num(values: Record<string, number>, key: string, fallback = 0): number {
  const v = values[key];
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function fmt(n: number, decimals = 2): string {
  return Number.isFinite(n) ? n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : "—";
}

export const MATH_CALCULATORS: MathCalculatorDef[] = [
  {
    id: "pip-value",
    name: "Pip Value Calculator",
    category: "Sizing & Costs",
    formulaDisplay: "Pip Value = (Pip Size ÷ Quote-to-Account Rate) × Units Traded",
    variables: [
      { symbol: "Pip Size", meaning: "0.0001 for standard pairs (or 0.01 for JPY-quoted pairs)." },
      { symbol: "Units Traded", meaning: "Lots × 100,000 (e.g., 0.10 lot = 10,000 units)." },
      { symbol: "Conversion Rate", meaning: "1.0 if account currency matches quote currency (e.g., EUR/USD in USD); otherwise Quote/Account rate." },
    ],
    workedExample: "0.25 lots (25,000 units) on EUR/USD (pip 0.0001, conversion 1.0) = 0.0001 × 25,000 = $2.50 per pip.",
    inputs: [
      { key: "lots", label: "Position Size", unit: "lots", step: "0.01", min: 0.01, defaultValue: 0.2 },
      { key: "pipSize", label: "Pip Size (0.0001 or 0.01 JPY)", step: "0.0001", min: 0.0001, defaultValue: 0.0001 },
      { key: "quotePerAccount", label: "Quote Currency per 1 Account Unit", step: "0.001", min: 0.001, defaultValue: 1 },
    ],
    compute: (v) => {
      const lots = Math.max(0.001, num(v, "lots", 0.2));
      const pipSize = Math.max(0.00001, num(v, "pipSize", 0.0001));
      const conv = Math.max(0.0001, num(v, "quotePerAccount", 1));
      const units = lots * 100_000;
      const quotePipValue = units * pipSize;
      const accountPipValue = quotePipValue / conv;
      return {
        primaryLabel: "Estimated Value per Pip",
        primaryValue: `${fmt(accountPipValue, 2)} (Account Currency)`,
        secondaryMetrics: [
          { label: "Position Units", value: `${units.toLocaleString()} units` },
          { label: "Quote Currency / Pip", value: fmt(quotePipValue, 2) },
        ],
        steps: [
          `1) Units Traded = ${lots} lots × 100,000 = ${units.toLocaleString()} units`,
          `2) Raw Quote Pip Value = ${units.toLocaleString()} × ${pipSize} = ${fmt(quotePipValue, 4)}`,
          `3) Converted to Account Currency = ${fmt(quotePipValue, 4)} ÷ ${conv} = ${fmt(accountPipValue, 2)} per pip`,
        ],
        interpretation: `Each 1-pip price move changes open equity by approximately ${fmt(accountPipValue, 2)} before swap or commission.`,
        assumptionNote: "Estimate using your entered conversion rate; live broker cross-currency conversion fluctuates continuously.",
      };
    },
  },
  {
    id: "position-sizing",
    name: "Position Sizing Calculator",
    category: "Sizing & Costs",
    formulaDisplay: "Lots = (Account Balance × Risk %) ÷ (Stop Distance Pips × Pip Value per 1.0 Lot)",
    variables: [
      { symbol: "Account Balance", meaning: "Current account equity available." },
      { symbol: "Risk %", meaning: "Maximum percentage allowed to lose at stop-loss (commonly 0.5%–1.5%)." },
      { symbol: "Stop Distance", meaning: "Distance in pips from entry to structural invalidation + spread buffer." },
    ],
    workedExample: "$5,000 balance × 1% = $50 risk. With a 25-pip stop at $10/pip/lot: $50 ÷ (25 × $10) = 0.20 lots.",
    inputs: [
      { key: "balance", label: "Account Balance", unit: "$", step: "100", min: 10, defaultValue: 5000 },
      { key: "riskPct", label: "Risk Percentage", unit: "%", step: "0.1", min: 0.05, max: 25, defaultValue: 1 },
      { key: "stopPips", label: "Stop-Loss Distance", unit: "pips", step: "0.5", min: 0.5, defaultValue: 25 },
      { key: "pipPerStdLot", label: "Pip Value per 1.00 Standard Lot", unit: "$", step: "0.5", min: 0.5, defaultValue: 10 },
    ],
    compute: (v) => {
      const balance = Math.max(1, num(v, "balance", 5000));
      const riskPct = Math.max(0.01, num(v, "riskPct", 1));
      const stopPips = Math.max(0.1, num(v, "stopPips", 25));
      const pipPerStd = Math.max(0.1, num(v, "pipPerStdLot", 10));
      const riskAmount = balance * (riskPct / 100);
      const exactLots = riskAmount / (stopPips * pipPerStd);
      const microRounded = Math.floor(exactLots * 100) / 100;
      return {
        primaryLabel: "Recommended Position Size",
        primaryValue: `${fmt(exactLots, 2)} lots (${microRounded.toFixed(2)} floored)`,
        secondaryMetrics: [
          { label: "Max Risk Amount", value: `$${fmt(riskAmount, 2)}` },
          { label: "Micro Lots (0.01)", value: `${Math.floor(exactLots * 100)} micro lots` },
        ],
        steps: [
          `1) Dollar Risk Budget = $${fmt(balance)} × (${riskPct}% ÷ 100) = $${fmt(riskAmount)}`,
          `2) Stop Cost per 1.00 Lot = ${stopPips} pips × $${fmt(pipPerStd)}/pip = $${fmt(stopPips * pipPerStd)}`,
          `3) Exact Lots = $${fmt(riskAmount)} ÷ $${fmt(stopPips * pipPerStd)} = ${fmt(exactLots, 4)} lots (floor to ${microRounded.toFixed(2)} micro lots)`,
        ],
        interpretation:
          exactLots < 0.01
            ? "Even the minimum 0.01 micro lot exceeds your dollar risk budget—skip the trade or increase demo account capital."
            : riskPct > 2
              ? "Caution: risking over 2% per trade significantly increases drawdown severity during normal losing streaks."
              : "Sizing keeps stop-loss risk aligned cleanly within disciplined fractional risk parameters.",
        assumptionNote: "Rounding down to the nearest 0.01 lot prevents accidental over-risking; slippage and wider spreads can still add minor extra loss.",
      };
    },
  },
  {
    id: "risk-percentage",
    name: "Risk Percentage Calculator",
    category: "Sizing & Costs",
    formulaDisplay: "Risk % = (Lots × Stop Pips × Pip Value per 1.0 Lot ÷ Account Equity) × 100",
    variables: [
      { symbol: "Lots", meaning: "Planned trade volume in standard lots." },
      { symbol: "Stop Pips", meaning: "Pips between entry and hard stop-loss." },
    ],
    workedExample: "0.30 lots with a 30-pip stop ($10/pip/lot) on $4,500 equity risks $90 ÷ $4,500 = 2.00%.",
    inputs: [
      { key: "equity", label: "Account Equity", unit: "$", step: "100", min: 10, defaultValue: 4500 },
      { key: "lots", label: "Planned Lot Size", unit: "lots", step: "0.01", min: 0.01, defaultValue: 0.3 },
      { key: "stopPips", label: "Stop Distance", unit: "pips", step: "0.5", min: 0.5, defaultValue: 30 },
      { key: "pipPerStdLot", label: "Pip Value per 1.00 Lot", unit: "$", step: "0.5", min: 0.5, defaultValue: 10 },
    ],
    compute: (v) => {
      const equity = Math.max(1, num(v, "equity", 4500));
      const lots = Math.max(0.01, num(v, "lots", 0.3));
      const stop = Math.max(0.1, num(v, "stopPips", 30));
      const pipStd = Math.max(0.1, num(v, "pipPerStdLot", 10));
      const riskUsd = lots * stop * pipStd;
      const pct = (riskUsd / equity) * 100;
      return {
        primaryLabel: "Actual Account Risk Percentage",
        primaryValue: `${fmt(pct, 2)}% ($${fmt(riskUsd, 2)})`,
        secondaryMetrics: [
          { label: "10 Straight Losses Impact", value: `-${fmt((1 - (1 - Math.min(pct, 99) / 100) ** 10) * 100, 1)}%` },
        ],
        steps: [
          `1) Potential Stop Loss = ${lots} lots × ${stop} pips × $${fmt(pipStd)} = $${fmt(riskUsd)}`,
          `2) Risk % = ($${fmt(riskUsd)} ÷ $${fmt(equity)}) × 100 = ${fmt(pct, 2)}%`,
        ],
        interpretation:
          pct <= 1.5
            ? "Conservative risk exposure suitable for absorbing variance across 50+ trade blocks."
            : pct <= 3
              ? "Moderate risk—ensure correlated open trades do not stack total exposure."
              : "Elevated risk per trade! A typical 6-loss streak at this sizing causes heavy drawdown.",
        assumptionNote: "Verify stop execution excludes news gap slippage and widening rollover spreads.",
      };
    },
  },
  {
    id: "stop-loss-distance",
    name: "Stop-Loss Distance Calculator",
    category: "Sizing & Costs",
    formulaDisplay: "Pips = |Entry Price − Stop Price| ÷ Pip Size",
    variables: [
      { symbol: "Entry / Stop Price", meaning: "Exact numeric exchange quotes (e.g. 1.08500 and 1.08220)." },
      { symbol: "Pip Multiplier", meaning: "10,000 for 4/5-decimal pairs; 100 for JPY pairs." },
    ],
    workedExample: "Entry 1.08500 and Stop 1.08220 → |0.00280| × 10,000 = 28.0 pips.",
    inputs: [
      { key: "entryPrice", label: "Entry Price", step: "0.0001", min: 0.0001, defaultValue: 1.085 },
      { key: "stopPrice", label: "Stop-Loss Price", step: "0.0001", min: 0.0001, defaultValue: 1.0822 },
      { key: "pipSize", label: "Pip Size (0.0001 or 0.01 JPY)", step: "0.0001", min: 0.0001, defaultValue: 0.0001 },
      { key: "spreadPips", label: "Spread Cushion", unit: "pips", step: "0.1", min: 0, defaultValue: 1.2 },
    ],
    compute: (v) => {
      const entry = num(v, "entryPrice", 1.085);
      const stop = num(v, "stopPrice", 1.0822);
      const pipSize = Math.max(0.00001, num(v, "pipSize", 0.0001));
      const spread = Math.max(0, num(v, "spreadPips", 1.2));
      const rawPips = Math.abs(entry - stop) / pipSize;
      const bufferedPips = rawPips + spread;
      return {
        primaryLabel: "Stop-Loss Distance",
        primaryValue: `${fmt(rawPips, 1)} pips (${fmt(bufferedPips, 1)} w/ spread)`,
        secondaryMetrics: [
          { label: "Price Delta", value: Math.abs(entry - stop).toFixed(5) },
          { label: "Spread Share", value: `${rawPips > 0 ? fmt((spread / rawPips) * 100, 1) : "0.0"}%` },
        ],
        steps: [
          `1) Absolute Price Distance = |${entry} − ${stop}| = ${Math.abs(entry - stop).toFixed(5)}`,
          `2) Raw Pips = ${Math.abs(entry - stop).toFixed(5)} ÷ ${pipSize} = ${fmt(rawPips, 1)} pips`,
          `3) With ${spread} pip spread cushion = ${fmt(bufferedPips, 1)} pips`,
        ],
        interpretation:
          rawPips > 0 && spread / rawPips > 0.15
            ? "Spread exceeds 15% of stop width—consider whether this stop is overly tight for current execution costs."
            : "Stop width accommodates normal spread overhead cleanly.",
        assumptionNote: "Remember short stops execute at Ask; adding spread cushion protects against premature Bid-chart touches.",
      };
    },
  },
  {
    id: "risk-reward-ratio",
    name: "Risk-to-Reward Ratio Calculator",
    category: "Sizing & Costs",
    formulaDisplay: "Reward:Risk = |Take Profit − Entry| ÷ |Entry − Stop Loss|",
    variables: [
      { symbol: "Reward Distance", meaning: "Distance from entry to take-profit target." },
      { symbol: "Risk Distance", meaning: "Distance from entry to invalidation stop-loss." },
    ],
    workedExample: "Long at 1.0800, Stop 1.0775 (25 pips), Target 1.0865 (65 pips) → 65 ÷ 25 = 2.60R (1:2.60).",
    inputs: [
      { key: "entryPrice", label: "Entry Price", step: "0.0001", min: 0.0001, defaultValue: 1.08 },
      { key: "stopPrice", label: "Stop-Loss Price", step: "0.0001", min: 0.0001, defaultValue: 1.0775 },
      { key: "targetPrice", label: "Take-Profit Price", step: "0.0001", min: 0.0001, defaultValue: 1.0865 },
    ],
    compute: (v) => {
      const entry = num(v, "entryPrice", 1.08);
      const stop = num(v, "stopPrice", 1.0775);
      const target = num(v, "targetPrice", 1.0865);
      const risk = Math.abs(entry - stop);
      const reward = Math.abs(target - entry);
      const rr = risk > 0 ? reward / risk : 0;
      const breakEvenWin = rr > 0 ? (1 / (1 + rr)) * 100 : 100;
      return {
        primaryLabel: "Planned Risk-to-Reward Ratio",
        primaryValue: `1 : ${fmt(rr, 2)} (${fmt(rr, 2)}R)`,
        secondaryMetrics: [
          { label: "Break-Even Win Rate", value: `${fmt(breakEvenWin, 1)}%` },
          { label: "Risk / Reward Span", value: `${risk.toFixed(5)} / ${reward.toFixed(5)}` },
        ],
        steps: [
          `1) Risk Distance = |${entry} − ${stop}| = ${risk.toFixed(5)}`,
          `2) Reward Distance = |${target} − ${entry}| = ${reward.toFixed(5)}`,
          `3) R-Multiple = ${reward.toFixed(5)} ÷ ${risk.toFixed(5)} = ${fmt(rr, 2)}R`,
          `4) Theoretical Break-Even Win Rate = 1 ÷ (1 + ${fmt(rr, 2)}) = ${fmt(breakEvenWin, 1)}%`,
        ],
        interpretation:
          rr < 1
            ? "Sub-1:1 ratio requires a high win rate (>50% plus costs) just to break even—verify high probability."
            : "Positive asymmetry reduces required win rate; confirm the target sits BEFORE major opposing barriers.",
        assumptionNote: "Ignores spread/commission drag, which slightly raises actual break-even win rate.",
      };
    },
  },
  {
    id: "potential-pnl",
    name: "Potential Profit & Loss Calculator",
    category: "Sizing & Costs",
    formulaDisplay: "Net P&L = (Target/Stop Pips × Lots × Pip Value/Lot) − Commission",
    variables: [
      { symbol: "Gross P&L", meaning: "Pip movement × lot exposure × pip value." },
      { symbol: "Commission / Swap", meaning: "Round-turn execution costs deducted from gross move." },
    ],
    workedExample: "0.20 lots ($2/pip): +55 pips TP minus $1.40 commission = +$108.60; -22 pips SL = -$45.40.",
    inputs: [
      { key: "lots", label: "Position Size", unit: "lots", step: "0.01", min: 0.01, defaultValue: 0.2 },
      { key: "pipPerStdLot", label: "Pip Value per 1.00 Lot", unit: "$", step: "0.5", min: 0.5, defaultValue: 10 },
      { key: "tpPips", label: "Target Distance", unit: "pips", step: "1", min: 1, defaultValue: 55 },
      { key: "slPips", label: "Stop Distance", unit: "pips", step: "1", min: 1, defaultValue: 22 },
      { key: "roundCommission", label: "Round-Turn Commission", unit: "$", step: "0.5", min: 0, defaultValue: 1.4 },
    ],
    compute: (v) => {
      const lots = Math.max(0.01, num(v, "lots", 0.2));
      const pipStd = Math.max(0.1, num(v, "pipPerStdLot", 10));
      const tp = Math.max(0, num(v, "tpPips", 55));
      const sl = Math.max(0.1, num(v, "slPips", 22));
      const comm = Math.max(0, num(v, "roundCommission", 1.4));
      const pipVal = lots * pipStd;
      const netProfit = tp * pipVal - comm;
      const netLoss = sl * pipVal + comm;
      return {
        primaryLabel: "Cost-Adjusted Target vs. Stop",
        primaryValue: `+$${fmt(netProfit, 2)} / -$${fmt(netLoss, 2)}`,
        secondaryMetrics: [
          { label: "Dollar per Pip", value: `$${fmt(pipVal, 2)}` },
          { label: "Net R:R After Commission", value: `1 : ${fmt(netProfit / Math.max(0.01, netLoss), 2)}` },
        ],
        steps: [
          `1) Position Pip Value = ${lots} lots × $${fmt(pipStd)} = $${fmt(pipVal)}/pip`,
          `2) Net Win at Target = (${tp} × $${fmt(pipVal)}) − $${fmt(comm)} = +$${fmt(netProfit)}`,
          `3) Net Loss at Stop = (${sl} × $${fmt(pipVal)}) + $${fmt(comm)} = -$${fmt(netLoss)}`,
        ],
        interpretation: "Notice commissions slightly compress wins and enlarge losses—always include fees when judging net R:R.",
        assumptionNote: "Excludes overnight swap/rollover interest if held past 22:00 UTC.",
      };
    },
  },
  {
    id: "margin-calc",
    name: "Margin Calculation",
    category: "Sizing & Costs",
    formulaDisplay: "Required Margin = (Lots × 100,000 × Base-to-Account Price) ÷ Leverage",
    variables: [
      { symbol: "Notional Value", meaning: "Total currency exposure controlled in account currency." },
      { symbol: "Max Leverage", meaning: "Broker account leverage denominator (e.g., 30 for 1:30)." },
    ],
    workedExample: "0.20 lots EUR/USD at 1.0850 ($21,700 notional) with 1:30 leverage requires $21,700 ÷ 30 = $723.33 margin.",
    inputs: [
      { key: "lots", label: "Position Size", unit: "lots", step: "0.01", min: 0.01, defaultValue: 0.2 },
      { key: "baseToAccount", label: "Base-to-Account Exchange Rate", step: "0.001", min: 0.01, defaultValue: 1.085 },
      { key: "leverage", label: "Account Leverage (e.g. 30 for 1:30)", step: "1", min: 1, max: 2000, defaultValue: 30 },
      { key: "equity", label: "Current Account Equity", unit: "$", step: "100", min: 10, defaultValue: 5000 },
    ],
    compute: (v) => {
      const lots = Math.max(0.01, num(v, "lots", 0.2));
      const rate = Math.max(0.001, num(v, "baseToAccount", 1.085));
      const lev = Math.max(1, num(v, "leverage", 30));
      const equity = Math.max(1, num(v, "equity", 5000));
      const notional = lots * 100_000 * rate;
      const reqMargin = notional / lev;
      const freeMargin = equity - reqMargin;
      const marginLevel = reqMargin > 0 ? (equity / reqMargin) * 100 : 0;
      return {
        primaryLabel: "Required Used Margin",
        primaryValue: `$${fmt(reqMargin, 2)}`,
        secondaryMetrics: [
          { label: "Notional Exposure", value: `$${fmt(notional, 0)}` },
          { label: "Free Margin Remaining", value: `$${fmt(freeMargin, 2)}` },
          { label: "Margin Level", value: `${fmt(marginLevel, 1)}%` },
        ],
        steps: [
          `1) Notional Position = ${lots} × 100,000 × ${rate} = $${fmt(notional)}`,
          `2) Required Margin = $${fmt(notional)} ÷ ${lev} = $${fmt(reqMargin)}`,
          `3) Free Margin = $${fmt(equity)} − $${fmt(reqMargin)} = $${fmt(freeMargin)}`,
        ],
        interpretation:
          freeMargin <= 0
            ? "Insufficient equity to cover collateral for this position size."
            : marginLevel < 200
              ? "Low margin cushion—vulnerable to margin call if additional positions or losses occur."
              : "Healthy free margin buffer.",
        assumptionNote: "Margin rates differ by jurisdiction, account tier, and weekend margin rules.",
      };
    },
  },
  {
    id: "leverage-calc",
    name: "Effective Leverage Calculator",
    category: "Sizing & Costs",
    formulaDisplay: "Effective Leverage = Total Open Notional Value ÷ Account Equity",
    variables: [
      { symbol: "Total Notional", meaning: "Sum of all open position sizes converted to account currency." },
      { symbol: "Account Equity", meaning: "Current net liquidation value of the account." },
    ],
    workedExample: "$21,700 open exposure on a $5,000 account equals 4.34:1 effective leverage.",
    inputs: [
      { key: "totalLots", label: "Total Open Lots", unit: "lots", step: "0.01", min: 0.01, defaultValue: 0.2 },
      { key: "baseToAccount", label: "Average Base/Account Rate", step: "0.01", min: 0.01, defaultValue: 1.085 },
      { key: "equity", label: "Account Equity", unit: "$", step: "100", min: 10, defaultValue: 5000 },
    ],
    compute: (v) => {
      const lots = Math.max(0.01, num(v, "totalLots", 0.2));
      const rate = Math.max(0.001, num(v, "baseToAccount", 1.085));
      const equity = Math.max(1, num(v, "equity", 5000));
      const notional = lots * 100_000 * rate;
      const eff = notional / equity;
      return {
        primaryLabel: "True Effective Leverage",
        primaryValue: `${fmt(eff, 2)} : 1`,
        secondaryMetrics: [
          { label: "Total Notional Exposure", value: `$${fmt(notional, 0)}` },
          { label: "1% Price Swing Account Impact", value: `${fmt(eff, 2)}%` },
        ],
        steps: [
          `1) Open Notional Value = ${lots} × 100,000 × ${rate} = $${fmt(notional)}`,
          `2) Effective Leverage = $${fmt(notional)} ÷ $${fmt(equity)} = ${fmt(eff, 2)}:1`,
        ],
        interpretation:
          eff <= 5
            ? "Low effective leverage (<5:1)—consistent with institutional conservative risk sizing."
            : eff <= 15
              ? "Moderate effective leverage—ensure hard stop-losses enforce ≤1%–2% equity risk."
              : "High effective leverage! A mere 1% currency move shifts equity by double digits.",
        assumptionNote: "Effective leverage measures real portfolio gearing regardless of broker maximum leverage limits.",
      };
    },
  },
  {
    id: "win-rate",
    name: "Win Rate Calculator",
    category: "Performance & Edge",
    formulaDisplay: "Win Rate % = (Winning Trades ÷ Total Decisive Trades) × 100",
    variables: [
      { symbol: "Winning Trades", meaning: "Closed trades finishing positive net of costs." },
      { symbol: "Losing Trades", meaning: "Closed trades finishing negative net of costs." },
    ],
    workedExample: "24 wins and 36 losses → 24 ÷ 60 = 40.0% win rate.",
    inputs: [
      { key: "wins", label: "Winning Trades", step: "1", min: 0, defaultValue: 24 },
      { key: "losses", label: "Losing Trades", step: "1", min: 0, defaultValue: 36 },
      { key: "breakeven", label: "Scratch / Breakeven Trades", step: "1", min: 0, defaultValue: 4 },
    ],
    compute: (v) => {
      const wins = Math.max(0, Math.round(num(v, "wins", 24)));
      const losses = Math.max(0, Math.round(num(v, "losses", 36)));
      const be = Math.max(0, Math.round(num(v, "breakeven", 4)));
      const decisive = wins + losses;
      const total = decisive + be;
      const wrAll = total > 0 ? (wins / total) * 100 : 0;
      const wrDecisive = decisive > 0 ? (wins / decisive) * 100 : 0;
      const requiredPayoff = wrDecisive > 0 ? (100 - wrDecisive) / wrDecisive : 0;
      return {
        primaryLabel: "Win Rate (All Trades)",
        primaryValue: `${fmt(wrAll, 1)}% (${fmt(wrDecisive, 1)}% ex-BE)`,
        secondaryMetrics: [
          { label: "Total Sample Size", value: `${total} trades` },
          { label: "Min Avg R Needed to Break Even", value: `${fmt(requiredPayoff, 2)}R` },
        ],
        steps: [
          `1) Total Trades = ${wins} + ${losses} + ${be} = ${total}`,
          `2) Win Rate (All) = (${wins} ÷ ${total}) × 100 = ${fmt(wrAll, 1)}%`,
          `3) Min Avg Reward/Loss Ratio Required = (100 − ${fmt(wrDecisive, 1)}) ÷ ${fmt(wrDecisive, 1)} = ${fmt(requiredPayoff, 2)}R`,
        ],
        interpretation:
          total < 30
            ? "Sample size below 30 trades is statistically noisy—continue collecting unbiased demo data."
            : "Pair this win rate with Average Win/Loss to verify positive Expected Value.",
        assumptionNote: "Win rate alone never determines profitability without payoff asymmetry.",
      };
    },
  },
  {
    id: "expected-value",
    name: "Expected Value (Expectancy) Calculator",
    category: "Performance & Edge",
    formulaDisplay: "EV = (Win Prob × Avg Win) − (Loss Prob × Avg Loss) − Avg Cost",
    variables: [
      { symbol: "Win Prob", meaning: "Win rate expressed as decimal (e.g., 42% = 0.42)." },
      { symbol: "Avg Win / Loss", meaning: "Average net gain on winners vs. average loss magnitude on losers." },
    ],
    workedExample: "42% wins (+$220 avg) and 58% losses (-$100 avg) → (0.42×220) − (0.58×100) = +$34.40/trade.",
    inputs: [
      { key: "winRatePct", label: "Win Rate", unit: "%", step: "1", min: 0, max: 100, defaultValue: 42 },
      { key: "avgWin", label: "Average Win", unit: "$", step: "5", min: 0, defaultValue: 220 },
      { key: "avgLoss", label: "Average Loss (magnitude)", unit: "$", step: "5", min: 1, defaultValue: 100 },
      { key: "avgCost", label: "Extra Avg Cost / Slippage", unit: "$", step: "1", min: 0, defaultValue: 4 },
    ],
    compute: (v) => {
      const wr = Math.min(100, Math.max(0, num(v, "winRatePct", 42))) / 100;
      const lr = 1 - wr;
      const avgWin = Math.max(0, num(v, "avgWin", 220));
      const avgLoss = Math.max(0.01, num(v, "avgLoss", 100));
      const cost = Math.max(0, num(v, "avgCost", 4));
      const grossEv = wr * avgWin - lr * avgLoss;
      const netEv = grossEv - cost;
      const evR = netEv / avgLoss;
      return {
        primaryLabel: "Net Expected Value per Trade",
        primaryValue: `${netEv >= 0 ? "+" : "-"}$${fmt(Math.abs(netEv), 2)} (${evR >= 0 ? "+" : ""}${fmt(evR, 2)}R)`,
        secondaryMetrics: [
          { label: "Gross EV (Before Cost)", value: `$${fmt(grossEv, 2)}` },
          { label: "Projected 100-Trade Sum", value: `$${fmt(netEv * 100, 0)}` },
        ],
        steps: [
          `1) Expected Gain = ${fmt(wr * 100, 1)}% × $${fmt(avgWin)} = $${fmt(wr * avgWin)}`,
          `2) Expected Loss = ${fmt(lr * 100, 1)}% × $${fmt(avgLoss)} = $${fmt(lr * avgLoss)}`,
          `3) Net EV = $${fmt(wr * avgWin)} − $${fmt(lr * avgLoss)} − $${fmt(cost)} = $${fmt(netEv, 2)} (${fmt(evR, 2)}R)`,
        ],
        interpretation:
          netEv > 0
            ? "Positive net expectancy—assuming parameters hold out-of-sample, repeating rules systematically favors growth."
            : "Negative or zero expectancy—trading higher volume accelerates equity decay until edge or cost efficiency improves.",
        assumptionNote: "Past/assumed win rates and averages fluctuate across regimes; EV projections are illustrative estimates, never guarantees.",
      };
    },
  },
  {
    id: "profit-factor",
    name: "Profit Factor Calculator",
    category: "Performance & Edge",
    formulaDisplay: "Profit Factor = Gross Winning Dollars ÷ Gross Losing Dollars",
    variables: [
      { symbol: "Gross Profit", meaning: "Total sum of all winning trades." },
      { symbol: "Gross Loss", meaning: "Total absolute sum of all losing trades." },
    ],
    workedExample: "$6,400 gross wins ÷ $4,000 gross losses = 1.60 Profit Factor.",
    inputs: [
      { key: "grossProfit", label: "Gross Profits", unit: "$", step: "50", min: 0, defaultValue: 6400 },
      { key: "grossLoss", label: "Gross Losses (magnitude)", unit: "$", step: "50", min: 1, defaultValue: 4000 },
    ],
    compute: (v) => {
      const gp = Math.max(0, num(v, "grossProfit", 6400));
      const gl = Math.max(0.01, num(v, "grossLoss", 4000));
      const pf = gp / gl;
      const net = gp - gl;
      return {
        primaryLabel: "Profit Factor",
        primaryValue: fmt(pf, 2),
        secondaryMetrics: [
          { label: "Net P&L", value: `${net >= 0 ? "+" : "-"}$${fmt(Math.abs(net), 2)}` },
          { label: "Return per $1 Lost", value: `$${fmt(pf, 2)}` },
        ],
        steps: [
          `1) Profit Factor = $${fmt(gp)} ÷ $${fmt(gl)} = ${fmt(pf, 2)}`,
          `2) Net Surplus = $${fmt(gp)} − $${fmt(gl)} = $${fmt(net)}`,
        ],
        interpretation:
          pf < 1
            ? "Below 1.00: net losing system."
            : pf < 1.25
              ? "Thin margin (1.00–1.25): vulnerable to minor slippage or spread increases."
              : pf <= 2.5
                ? "Healthy robustness zone (1.25–2.50) if backed by ≥50–100 cost-adjusted trades."
                : "Very high (>2.50)—audit sample size and check for curve-fitting or outlier bias.",
        assumptionNote: "Always compute Profit Factor net of spreads, commissions, and swap.",
      };
    },
  },
  {
    id: "max-drawdown",
    name: "Maximum Drawdown & Recovery Calculator",
    category: "Growth & Ruin",
    formulaDisplay: "Drawdown % = ((Peak − Trough) ÷ Peak) × 100 | Recovery Gain % = DD ÷ (1 − DD)",
    variables: [
      { symbol: "Peak Equity", meaning: "Highest cumulative balance prior to decline." },
      { symbol: "Trough Equity", meaning: "Lowest balance reached before recovering past the peak." },
    ],
    workedExample: "Peak $10,000 falling to $7,200 = 28.0% drawdown, requiring +38.9% gain from $7,200 to break even.",
    inputs: [
      { key: "peak", label: "Peak Account Equity", unit: "$", step: "100", min: 10, defaultValue: 10000 },
      { key: "trough", label: "Trough Equity", unit: "$", step: "100", min: 1, defaultValue: 7200 },
    ],
    compute: (v) => {
      const peak = Math.max(1, num(v, "peak", 10000));
      const trough = Math.min(peak, Math.max(0.01, num(v, "trough", 7200)));
      const ddFrac = (peak - trough) / peak;
      const ddPct = ddFrac * 100;
      const recoveryPct = ddFrac < 1 ? (ddFrac / (1 - ddFrac)) * 100 : Infinity;
      return {
        primaryLabel: "Drawdown vs. Recovery Hurdle",
        primaryValue: `-${fmt(ddPct, 1)}% DD → Needs +${fmt(recoveryPct, 1)}%`,
        secondaryMetrics: [
          { label: "Dollar Decline", value: `-$${fmt(peak - trough, 2)}` },
          { label: "Asymmetry Multiplier", value: `${fmt(ddPct > 0 ? recoveryPct / ddPct : 1, 2)}×` },
        ],
        steps: [
          `1) Drawdown % = (($${fmt(peak)} − $${fmt(trough)}) ÷ $${fmt(peak)}) × 100 = ${fmt(ddPct, 2)}%`,
          `2) Required Gain from Trough = ($${fmt(peak - trough)} ÷ $${fmt(trough)}) × 100 = +${fmt(recoveryPct, 2)}%`,
        ],
        interpretation:
          ddPct > 30
            ? "Severe asymmetry: above 30% drawdown, recovery becomes mathematically punishing—reduce risk unit size immediately."
            : "Manageable drawdown if risk per trade stays conservative.",
        assumptionNote: "Asymmetric recovery math is an exact arithmetic identity regardless of trading strategy.",
      };
    },
  },
  {
    id: "avg-win-loss",
    name: "Average Win / Average Loss Calculator",
    category: "Performance & Edge",
    formulaDisplay: "Payoff Ratio = (Total Win $ ÷ #Wins) ÷ (Total Loss $ ÷ #Losses)",
    variables: [
      { symbol: "Average Win", meaning: "Mean profit across all winning trades." },
      { symbol: "Average Loss", meaning: "Mean magnitude lost across all losing trades." },
    ],
    workedExample: "18 wins ($3,960) & 27 losses ($2,430) → Avg Win $220, Avg Loss $90 → Payoff Ratio = 2.44.",
    inputs: [
      { key: "totalWinsDollar", label: "Sum of Winning Trades", unit: "$", step: "50", min: 0, defaultValue: 3960 },
      { key: "winCount", label: "Number of Wins", step: "1", min: 1, defaultValue: 18 },
      { key: "totalLossDollar", label: "Sum of Losing Trades (magnitude)", unit: "$", step: "50", min: 1, defaultValue: 2430 },
      { key: "lossCount", label: "Number of Losses", step: "1", min: 1, defaultValue: 27 },
    ],
    compute: (v) => {
      const winSum = Math.max(0, num(v, "totalWinsDollar", 3960));
      const winN = Math.max(1, Math.round(num(v, "winCount", 18)));
      const lossSum = Math.max(0.01, num(v, "totalLossDollar", 2430));
      const lossN = Math.max(1, Math.round(num(v, "lossCount", 27)));
      const avgW = winSum / winN;
      const avgL = lossSum / lossN;
      const payoff = avgW / avgL;
      const wr = winN / (winN + lossN);
      const ev = wr * avgW - (1 - wr) * avgL;
      return {
        primaryLabel: "Payoff Ratio (Avg Win : Avg Loss)",
        primaryValue: `${fmt(payoff, 2)} : 1`,
        secondaryMetrics: [
          { label: "Average Win", value: `+$${fmt(avgW, 2)}` },
          { label: "Average Loss", value: `-$${fmt(avgL, 2)}` },
          { label: "Implied EV / Trade", value: `${ev >= 0 ? "+" : "-"}$${fmt(Math.abs(ev), 2)}` },
        ],
        steps: [
          `1) Average Win = $${fmt(winSum)} ÷ ${winN} = $${fmt(avgW, 2)}`,
          `2) Average Loss = $${fmt(lossSum)} ÷ ${lossN} = $${fmt(avgL, 2)}`,
          `3) Payoff Ratio = $${fmt(avgW, 2)} ÷ $${fmt(avgL, 2)} = ${fmt(payoff, 2)}`,
        ],
        interpretation: "Compare Payoff Ratio to your planned R:R target; large gaps indicate early exits or widened stops.",
        assumptionNote: "Verify all recorded demo/backtest trades include transaction fees.",
      };
    },
  },
  {
    id: "compounding",
    name: "Compound Growth Estimator (Illustrative)",
    category: "Growth & Ruin",
    formulaDisplay: "Ending Capital = Starting Capital × (1 + Net Rate)^Periods",
    variables: [
      { symbol: "Rate", meaning: "Hypothetical steady period return (real trading fluctuates around mean)." },
      { symbol: "Periods", meaning: "Number of compounding intervals (months/quarters)." },
    ],
    workedExample: "$2,000 compounded at illustrative 2.5%/month for 24 months = $2,000 × (1.025)^24 = $3,617.45.",
    inputs: [
      { key: "principal", label: "Starting Capital", unit: "$", step: "100", min: 10, defaultValue: 2000 },
      { key: "ratePct", label: "Hypothetical Period Return", unit: "%", step: "0.25", min: -50, max: 50, defaultValue: 2.5 },
      { key: "periods", label: "Number of Periods", step: "1", min: 1, max: 120, defaultValue: 24 },
    ],
    compute: (v) => {
      const p = Math.max(1, num(v, "principal", 2000));
      const r = num(v, "ratePct", 2.5) / 100;
      const n = Math.max(1, Math.min(120, Math.round(num(v, "periods", 24))));
      const ending = p * (1 + r) ** n;
      const simple = p * (1 + r * n);
      const totalGainPct = ((ending - p) / p) * 100;
      return {
        primaryLabel: "Illustrative Compounded Value",
        primaryValue: `$${fmt(ending, 2)} (${totalGainPct >= 0 ? "+" : ""}${fmt(totalGainPct, 1)}%)`,
        secondaryMetrics: [
          { label: "Without Compounding (Simple)", value: `$${fmt(simple, 2)}` },
          { label: "Compounding Bonus", value: `$${fmt(ending - simple, 2)}` },
        ],
        steps: [
          `1) Growth Factor per Period = 1 + (${fmt(r * 100, 2)}% ÷ 100) = ${(1 + r).toFixed(4)}`,
          `2) Compound Multiplier = ${(1 + r).toFixed(4)}^${n} = ${((1 + r) ** n).toFixed(4)}`,
          `3) Ending Capital = $${fmt(p)} × ${((1 + r) ** n).toFixed(4)} = $${fmt(ending, 2)}`,
        ],
        interpretation:
          "Mathematical illustration only. Real market returns arrive unevenly with drawdown months that drag geometric growth below flat averages.",
        assumptionNote: "Does NOT predict future returns; ignores tax drag, withdrawal needs, and liquidity ceilings at large sizes.",
      };
    },
  },
  {
    id: "risk-of-ruin",
    name: "Risk of Ruin & Streak Simulator",
    category: "Growth & Ruin",
    formulaDisplay: "RoR ≈ ((1 − Edge) ÷ (1 + Edge)) ^ Capital_Units (Discrete Bound Estimate)",
    variables: [
      { symbol: "Win Rate & Payoff", meaning: "Determine normalized edge per unit risked." },
      { symbol: "Ruin Drawdown %", meaning: "Drawdown threshold considered unrecoverable (e.g., 50%)." },
    ],
    workedExample: "45% win rate at 2R (+0.35R EV) risking 1% per trade against a 50% ruin floor yields <0.1% theoretical ruin risk.",
    inputs: [
      { key: "winRatePct", label: "Win Rate", unit: "%", step: "1", min: 1, max: 99, defaultValue: 45 },
      { key: "payoffR", label: "Average Win (in R)", unit: "R", step: "0.1", min: 0.2, max: 10, defaultValue: 2 },
      { key: "riskPerTradePct", label: "Risk per Trade", unit: "%", step: "0.25", min: 0.25, max: 25, defaultValue: 1 },
      { key: "ruinLevelPct", label: "Ruin Drawdown Floor", unit: "%", step: "5", min: 10, max: 100, defaultValue: 50 },
    ],
    compute: (v) => {
      const w = Math.min(0.99, Math.max(0.01, num(v, "winRatePct", 45) / 100));
      const b = Math.max(0.1, num(v, "payoffR", 2));
      const riskPct = Math.max(0.1, num(v, "riskPerTradePct", 1));
      const ruinFloor = Math.max(5, Math.min(100, num(v, "ruinLevelPct", 50)));
      const evR = w * b - (1 - w);
      const lossProb = 1 - w;
      const unitsToRuin = ruinFloor / riskPct;

      // Normalized discrete risk-of-ruin approximation for asymmetric payoff
      const adjEdge = Math.min(0.99, Math.max(-0.99, (w * b - lossProb) / b));
      let rorPct = 100;
      if (adjEdge > 0) {
        const ratio = (1 - adjEdge) / (1 + adjEdge);
        rorPct = Math.min(100, Math.max(0, ratio ** unitsToRuin * 100));
      }
      const streak6 = lossProb ** 6 * 100;
      const ddAfter6 = (1 - (1 - riskPct / 100) ** 6) * 100;

      return {
        primaryLabel: `Estimated Ruin Odds (-${ruinFloor}% Floor)`,
        primaryValue: evR <= 0 ? "100.0% (Negative EV)" : `${rorPct < 0.01 ? "< 0.01" : fmt(rorPct, 2)}%`,
        secondaryMetrics: [
          { label: "Expected Value / Trade", value: `${evR >= 0 ? "+" : ""}${fmt(evR, 3)}R` },
          { label: "Risk Units to Floor", value: `${fmt(unitsToRuin, 1)} R-units` },
          { label: "6-Loss Streak Odds / DD", value: `${fmt(streak6, 2)}% / -${fmt(ddAfter6, 1)}%` },
        ],
        steps: [
          `1) Expected Value = (${fmt(w * 100, 0)}% × ${b}R) − (${fmt(lossProb * 100, 0)}% × 1R) = ${evR >= 0 ? "+" : ""}${fmt(evR, 3)}R`,
          `2) Capital Cushion to -${ruinFloor}% Floor = ${ruinFloor}% ÷ ${riskPct}% = ${fmt(unitsToRuin, 1)} losing R-units`,
          `3) Chance of 6 Straight Losses = (${fmt(lossProb, 2)})^6 = ${fmt(streak6, 2)}% (causing -${fmt(ddAfter6, 1)}% compounded drawdown)`,
        ],
        interpretation:
          evR <= 0
            ? "Expectancy ≤ 0 guarantees eventual ruin regardless of sizing; fix edge and cost drag first."
            : rorPct > 5
              ? "Elevated ruin risk! Reduce risk % per trade immediately so normal losing streaks cannot threaten survival."
              : "Well-buffered against normal sequence variance provided rules and stops are strictly obeyed.",
        assumptionNote: "Uses closed-form statistical approximation assuming independent trials and constant parameters.",
      };
    },
  },
];
