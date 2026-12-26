import type { OhlcBar } from "./candlesticks-data";
import type { DiagramKind } from "./roadmap-levels-1-5";

export type LabCategory =
  | "candlestick"
  | "chart-pattern"
  | "market-structure"
  | "support-resistance"
  | "risk-calculation"
  | "position-sizing"
  | "sample-chart"
  | "strategy-building";

export interface LabExercise {
  id: string;
  category: LabCategory;
  categoryLabel: string;
  title: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  scenarioLabel: string;
  prompt: string;
  bars?: OhlcBar[];
  diagramType?: DiagramKind;
  diagramCaption?: string;
  kind: "choice" | "numeric" | "rule-builder";
  options?: string[];
  correctIndex?: number;
  numericTarget?: {
    unit: string;
    expected: number;
    tolerance: number;
    hintFormula: string;
  };
  ruleBuilderChoices?: {
    items: string[];
    requiredItems: string[];
  };
  mistakeExplanation: string;
  correctReasoning: string;
}

export const LAB_CATEGORIES: { id: LabCategory | "all"; label: string }[] = [
  { id: "all", label: "All Labs" },
  { id: "candlestick", label: "Candlestick ID" },
  { id: "chart-pattern", label: "Chart Patterns" },
  { id: "market-structure", label: "Market Structure" },
  { id: "support-resistance", label: "Support & Resistance" },
  { id: "risk-calculation", label: "Risk Calculation" },
  { id: "position-sizing", label: "Position Sizing" },
  { id: "sample-chart", label: "Sample Chart Analysis" },
  { id: "strategy-building", label: "Strategy Rules" },
];

export const LAB_EXERCISES: LabExercise[] = [
  {
    id: "lab-cs-1",
    category: "candlestick",
    categoryLabel: "Candlestick Identification",
    title: "Diagnose Support Liquidity Rejection (Educational Sample)",
    difficulty: "Beginner",
    scenarioLabel: "Educational Sample · EUR/USD H4 Conceptual Sequence",
    prompt:
      "After three bearish sessions approaching prior weekly support at 1.0780, Candle 4 dips sharply lower before closing near its open/high. Identify the pattern and next disciplined step.",
    bars: [
      { label: "1", open: 84, high: 86, low: 68, close: 70 },
      { label: "2", open: 70, high: 72, low: 54, close: 56 },
      { label: "3", open: 56, high: 58, low: 43, close: 45 },
      { label: "4", open: 45, high: 49, low: 18, close: 47, highlight: true, annotation: "Support Zone" },
    ],
    kind: "choice",
    options: [
      "Bullish Hammer at support; wait for Candle 5 follow-through close above Candle 4's body/high and place structural invalidation below the lower wick.",
      "Shooting Star; enter short immediately with zero stop-loss.",
      "Hanging Man; sell aggressively because lower wicks always break down.",
    ],
    correctIndex: 0,
    mistakeExplanation:
      "Calling Candle 4 a Hanging Man or Shooting Star misses the preceding downtrend context and long lower wick absorption.",
    correctReasoning:
      "Because Candle 4 formed after a 3-bar decline into support with a long lower wick (>2× small top body), buyers absorbed selling pressure. Waiting for bullish confirmation protects against continuing downtrend pressure, with invalidation safely below the wick.",
  },
  {
    id: "lab-cs-2",
    category: "candlestick",
    categoryLabel: "Candlestick Identification",
    title: "Evaluate 3-Bar Topping Transition",
    difficulty: "Intermediate",
    scenarioLabel: "Educational Sample · GBP/USD H1 Conceptual Sequence",
    prompt:
      "Review bars 2–4 after a rally into daily resistance. What formation completed on Candle 4, and where is structural invalidation?",
    bars: [
      { label: "1", open: 24, high: 44, low: 22, close: 42 },
      { label: "2", open: 42, high: 72, low: 40, close: 70, highlight: true },
      { label: "3", open: 71, high: 82, low: 66, close: 69, highlight: true },
      { label: "4", open: 68, high: 70, low: 36, close: 39, highlight: true, annotation: "Close < 50% Bar 2" },
    ],
    kind: "choice",
    options: [
      "Evening Star reversal; Candle 4 closed below the midpoint of Candle 2, with structural invalidation above Candle 3's high.",
      "Three White Soldiers continuation.",
      "Morning Star bullish bottom.",
    ],
    correctIndex: 0,
    mistakeExplanation:
      "Evening Stars always appear after advances with a bearish Candle 4 piercing >50% into Candle 2; Morning Stars occur after declines.",
    correctReasoning:
      "Bar 2 shows bullish impulse, Bar 3 stalls in equilibrium near the top, and Bar 4 closes aggressively below half of Bar 2's body—completing a classic Evening Star with invalidation above the cluster high.",
  },
  {
    id: "lab-cp-1",
    category: "chart-pattern",
    categoryLabel: "Chart Patterns",
    title: "Distinguish Valid Neckline Break vs. Early Guess",
    difficulty: "Intermediate",
    scenarioLabel: "Educational Diagram · Classical Reversal Structure",
    prompt:
      "A chart shows a Left Shoulder at 1.1020, Head at 1.1090, and Right Shoulder forming at 1.1010 with neckline support at 1.0940 (current price: 1.0975). What is the analytically sound action?",
    diagramType: "head-shoulders",
    diagramCaption: "Head & Shoulders neckline confirmation rule.",
    kind: "choice",
    options: [
      "Wait—the pattern is NOT confirmed until price closes decisively below the 1.0940 neckline.",
      "Enter short immediately at 1.0975 because the Right Shoulder guarantees a neckline collapse.",
      "Put your stop-loss below 1.0940 for a short.",
    ],
    correctIndex: 0,
    mistakeExplanation:
      "Jumping in at 1.0975 predicts a breakdown before the 1.0940 Higher Low/neckline actually gives way, exposing you to bull continuation.",
    correctReasoning:
      "Classical H&S confirms only upon closing beneath the neckline (1.0940). Patience lets trapped longs liquidate on break or retest rather than guessing early.",
  },
  {
    id: "lab-ms-1",
    category: "market-structure",
    categoryLabel: "Market Structure",
    title: "Protected Higher Low & Structural Shift",
    difficulty: "Beginner",
    scenarioLabel: "Educational Diagram · HH/HL Sequence Audit",
    prompt:
      "Price makes Swing Low 1.0700 → Swing High 1.0820 → Higher Low 1.0750 → Higher High 1.0900 → pulls back to 1.0765 and bounces. Has the uptrend structure broken?",
    diagramType: "market-structure",
    diagramCaption: "Evaluating whether pullback violated the protected Higher Low.",
    kind: "choice",
    options: [
      "No—1.0765 remains above the protected Higher Low at 1.0750, keeping bullish HH/HL structure intact.",
      "Yes—any downward candle automatically turns the trend bearish.",
      "Yes—because price pulled back from 1.0900.",
    ],
    correctIndex: 0,
    mistakeExplanation:
      "Normal corrective pullbacks inside an uptrend always decline temporarily; structure breaks only when the protected Higher Low (1.0750) closes below.",
    correctReasoning:
      "Since 1.0765 stayed above 1.0750, sellers failed to break the prior Higher Low that generated the 1.0900 Higher High. Structure remains constructively bullish.",
  },
  {
    id: "lab-sr-1",
    category: "support-resistance",
    categoryLabel: "Support & Resistance",
    title: "Role Reversal vs. Mid-Range Trap",
    difficulty: "Beginner",
    scenarioLabel: "Educational Diagram · Horizontal Zone Mechanics",
    prompt:
      "USD/CAD spent 4 days bouncing between 1.3400 support and 1.3520 resistance. Price just closed H4 strongly at 1.3555 and gently pulls back toward 1.3520. How should you evaluate 1.3520 now?",
    diagramType: "pullback-retest",
    diagramCaption: "Broken resistance retested as potential polarity support.",
    kind: "choice",
    options: [
      "Monitor 1.3520 as potential role-reversal support—watching for bullish confirmation rather than blindly assuming it holds.",
      "Short blindly at 1.3520 claiming it is still ceiling resistance.",
      "Place a buy right at 1.3460 mid-range.",
    ],
    correctIndex: 0,
    mistakeExplanation:
      "Once an H4 body closes decisively above 1.3520, treating it blindly as short resistance fights clear breakout acceptance.",
    correctReasoning:
      "Polarity/role reversal turns broken ceiling 1.3520 into a candidate support zone. Still, confirmation at the retest confirms demand actually stepped in.",
  },
  {
    id: "lab-risk-1",
    category: "risk-calculation",
    categoryLabel: "Risk Calculation",
    title: "Calculate Exact Break-Even Win Rate",
    difficulty: "Intermediate",
    scenarioLabel: "Quantitative Risk Exercise · Expectancy Balance",
    prompt:
      "Your demo strategy uses an average target of 2.5R and hard stop of 1.0R (before transaction costs). Enter the minimum theoretical win rate percentage (%) needed just to break even.",
    kind: "numeric",
    numericTarget: {
      unit: "%",
      expected: 28.57,
      tolerance: 0.6,
      hintFormula: "Break-Even Win Rate % = (1 ÷ (1 + Reward_R)) × 100",
    },
    mistakeExplanation:
      "Remember to divide 1 by (1 + R:R), NOT 1 divided by R:R alone. At 2.5R, 1 ÷ 3.5 = 28.57%.",
    correctReasoning:
      "At 28.57% wins of +2.5R (0.2857 × 2.5 = +0.7143R) and 71.43% losses of -1.0R (-0.7143R), net EV equals 0 before spreads/commissions. Real strategies need a buffer above 28.57% to cover costs.",
  },
  {
    id: "lab-size-1",
    category: "position-sizing",
    categoryLabel: "Position Sizing",
    title: "Compute Proper Forex Lot Size from Stop Distance",
    difficulty: "Beginner",
    scenarioLabel: "Risk Sizing Drill · Standard USD-Quoted Pair",
    prompt:
      "Account Balance: $4,000 USD. Max Risk Allowed: 1.0% ($40). Structural Stop-Loss: 25 pips on EUR/USD (assume $10 per pip per 1.00 Standard Lot). Enter the exact lot size (e.g., 0.16).",
    kind: "numeric",
    numericTarget: {
      unit: "lots",
      expected: 0.16,
      tolerance: 0.01,
      hintFormula: "Lots = Risk Dollars ÷ (Stop Pips × $10)",
    },
    mistakeExplanation:
      "Risk Dollars = $4,000 × 0.01 = $40. Stop cost per 1.00 standard lot = 25 × $10 = $250. Dividing $40 ÷ $250 gives exact lots.",
    correctReasoning:
      "$40 ÷ (25 pips × $10/pip) = $40 ÷ $250 = 0.16 lots (1 mini + 6 micro lots). If stopped out across 25 pips, loss ≈ $40 (1%), ignoring tiny slippage.",
  },
  {
    id: "lab-chart-1",
    category: "sample-chart",
    categoryLabel: "Sample Chart Analysis",
    title: "Full Top-Down Scenario Audit (Labeled Sample Data)",
    difficulty: "Advanced",
    scenarioLabel: "Educational Sample · Multi-Factor Synthesis (Not Live Market Data)",
    prompt:
      "Scenario: D1 trend is bullish (HH/HL). Price pulls back to H4 support at 1.0800 (matching prior broken ceiling). On H1, Candle 5 sweeps 1.0792 and closes at 1.0812 (Hammer). Next opposing H4 resistance is 1.0890, spread is 1.2 pips, and US CPI releases in 15 minutes. What is the disciplined decision?",
    bars: [
      { label: "1", open: 72, high: 75, low: 59, close: 61 },
      { label: "2", open: 61, high: 64, low: 47, close: 49 },
      { label: "3", open: 49, high: 52, low: 35, close: 38 },
      { label: "4", open: 38, high: 43, low: 30, close: 34 },
      { label: "5", open: 34, high: 46, low: 14, close: 43, highlight: true, annotation: "Sweep + Hammer" },
    ],
    kind: "choice",
    options: [
      "Stand aside until after US CPI settles—major red-folder news in 15 minutes creates severe spread widening and unpredictable two-way slippage despite clean chart confluence.",
      "Open 3× normal lot size right before CPI because the Hammer guarantees an upward spike.",
      "Remove stop-loss so CPI noise doesn't trigger it.",
    ],
    correctIndex: 0,
    mistakeExplanation:
      "Clean technical confluence does NOT immunize a position against imminent Tier-1 macroeconomic event gaps and spread spikes.",
    correctReasoning:
      "Even with D1 trend, H4 polarity, and H1 liquidity sweep aligned, entering 15 minutes before US CPI violates risk management due to extreme slippage/spread risk. Professional discipline waits for post-news price acceptance.",
  },
  {
    id: "lab-strat-1",
    category: "strategy-building",
    categoryLabel: "Strategy Rule-Building",
    title: "Assemble a Coherent Pullback Strategy Rulebook",
    difficulty: "Intermediate",
    scenarioLabel: "Rule Architecture Workshop",
    prompt:
      "Select the 4 essential objective rules needed for a sound trend-pullback rulebook (avoid dangerous or unquantifiable rules).",
    kind: "rule-builder",
    ruleBuilderChoices: {
      items: [
        "1. Higher-timeframe structure must confirm HH/HL (or LH/LL) trend direction.",
        "2. Entry triggers only after candle close confirmation at a pre-marked support/resistance zone.",
        "3. Position size calculates dynamically from structural stop-loss distance to cap risk ≤ 1%.",
        "4. Skip setups if net Reward-to-Risk before the next barrier is below 1.5R or spread spikes.",
        "5. Double lot size automatically after every losing trade to recover fast.",
        "6. Enter immediately whenever a trade feels lucky without checking stops.",
      ],
      requiredItems: [
        "1. Higher-timeframe structure must confirm HH/HL (or LH/LL) trend direction.",
        "2. Entry triggers only after candle close confirmation at a pre-marked support/resistance zone.",
        "3. Position size calculates dynamically from structural stop-loss distance to cap risk ≤ 1%.",
        "4. Skip setups if net Reward-to-Risk before the next barrier is below 1.5R or spread spikes.",
      ],
    },
    mistakeExplanation:
      "Martingale doubling (option 5) and emotional guessing (option 6) rapidly escalate Risk of Ruin and destroy consistency.",
    correctReasoning:
      "A robust strategy combines 4 pillars: 1) Regime/structure filter, 2) Objective location + close trigger, 3) Fixed fractional dynamic sizing, and 4) Net R:R & cost gatekeeping.",
  },
];
