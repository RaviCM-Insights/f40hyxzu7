import type { DiagramKind } from "./roadmap-levels-1-5";

export interface BookChapter {
  id: string;
  bookId: string;
  number: number;
  title: string;
  subtopics: string[];
  simpleExplanation: string;
  detailedExample: string;
  formulas: { name: string; expression: string; note: string }[];
  diagramType: DiagramKind;
  diagramCaption: string;
  definitions: { term: string; meaning: string }[];
  revisionNotes: string[];
  chapterQuestions: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
}

export interface TradingBook {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  sources: { name: string; scope: string }[];
  chapters: BookChapter[];
}

export const TRADING_BOOKS: TradingBook[] = [
  {
    id: "book-forex-fundamentals",
    category: "Forex Fundamentals",
    title: "Currency Market Architecture & Execution Mechanics",
    subtitle: "How decentralized FX pairs are quoted, sized, margined, and affected by liquidity sessions and costs.",
    estimatedMinutes: 35,
    sources: [
      { name: "Bank for International Settlements (BIS) — Triennial Central Bank Survey framework", scope: "Over-the-counter FX market structure and global currency turnover hierarchy." },
      { name: "ISO 4217 Currency Code Standard", scope: "Standardized three-letter currency notation." },
    ],
    chapters: [
      {
        id: "ch-fx-1",
        bookId: "book-forex-fundamentals",
        number: 1,
        title: "Decentralized FX Pricing, Quoting & Cost Structure",
        subtopics: ["OTC Liquidity Network", "Base vs. Quote Valuation", "Bid/Ask Execution Asymmetry", "Spread & Slippage Drag"],
        simpleExplanation:
          "Spot Forex has no single central exchange; dealers stream simultaneous Bid (sell) and Ask (buy) quotes for currency pairs, and the gap between them represents immediate spread cost.",
        detailedExample:
          "Suppose EUR/USD quotes 1.08420 / 1.08434 (1.4-pip spread). A long trade enters at 1.08434 (Ask) and exits at 1.08420 (Bid) if closed immediately—starting -1.4 pips down. If you enter a short trade at 1.08420 (Bid), your stop-loss above resistance triggers on the Ask quote, requiring spread padding.",
        formulas: [
          { name: "Spread (Pips)", expression: "Spread = (Ask − Bid) ÷ Pip Size", note: "Pip Size = 0.0001 (0.01 for JPY pairs)." },
          { name: "Cost-to-Stop Ratio", expression: "Cost Drag % = (Effective Spread Pips ÷ Stop-Loss Pips) × 100", note: "High ratios (>15%) severely erode tight-stop strategies." },
        ],
        diagramType: "bid-ask-spread",
        diagramCaption: "Execution flow separating Ask-side buys from Bid-side sells.",
        definitions: [
          { term: "Base Currency", meaning: "First currency in the pair; fixed at 1 unit." },
          { term: "Quote Currency", meaning: "Second currency pricing 1 base unit; raw P&L settles here before account conversion." },
          { term: "Slippage", meaning: "Difference between requested fill price and actual execution price during fast news or thin order books." },
        ],
        revisionNotes: [
          "Standard charts display Bid prices by default; always buffer short stop-losses for the Ask spread.",
          "Spreads widen noticeably around 22:00 UTC rollover and red-folder macroeconomic announcements.",
        ],
        chapterQuestions: [
          {
            prompt: "Why do short positions sometimes stop out slightly before a visible candle touches the line on a standard Bid chart?",
            options: [
              "Because short trades close by buying back at the higher Ask price.",
              "Because Bid charts always lag by 24 hours.",
              "Because short trades have zero spread.",
            ],
            correctIndex: 0,
            explanation: "A short stop triggers when Ask reaches the stop level, even if Bid sits a spread below it.",
          },
          {
            prompt: "On USD/JPY, a 1.2-pip spread with a 10-pip stop consumes what fraction of initial trade risk immediately upon entry?",
            options: ["12%", "1.2%", "0.12%"],
            correctIndex: 0,
            explanation: "1.2 ÷ 10 = 12% immediate cost drag.",
          },
        ],
      },
      {
        id: "ch-fx-2",
        bookId: "book-forex-fundamentals",
        number: 2,
        title: "Lot Volume, Margin Collateral & Global Session Rhythms",
        subtopics: ["Standard, Mini & Micro Lots", "Used vs. Free Margin", "Effective Leverage vs. Max Leverage", "Sydney/Tokyo/London/NY Liquidity"],
        simpleExplanation:
          "Lot size sets currency exposure per pip, margin locks temporary collateral, and global trading sessions govern whether spreads and directional movement are smooth or erratic.",
        detailedExample:
          "On a $3,000 USD account with 1:30 max leverage, opening 0.10 lots (10,000 EUR) of EUR/USD at 1.0850 equals $10,850 notional exposure—requiring $361.67 used margin (effective leverage 3.6×). Even if a broker offers 1:500 leverage, effective risk still depends purely on lot size and stop distance.",
        formulas: [
          { name: "Effective Leverage", expression: "Effective Leverage = Total Open Notional Value ÷ Account Equity", note: "Measures true portfolio exposure." },
          { name: "Required Margin", expression: "Margin = Notional Value ÷ Leverage Ratio", note: "Collateral locked while trade remains open." },
        ],
        diagramType: "sessions-overlap",
        diagramCaption: "Session overlap periods driving peak London–New York institutional FX liquidity.",
        definitions: [
          { term: "Standard Lot", meaning: "100,000 units of the base currency." },
          { term: "Free Margin", meaning: "Account equity remaining beyond used margin to absorb adverse moves." },
        ],
        revisionNotes: [
          "Always distinguish broker maximum leverage from actual effective leverage on your equity.",
          "London–New York overlap generally provides tighter spreads and stronger trend continuation than rollover.",
        ],
        chapterQuestions: [
          {
            prompt: "What actually controls how much money you lose if a hard stop-loss is triggered?",
            options: [
              "Your chosen lot size multiplied by stop-loss distance (and pip value), not max available broker leverage.",
              "The broker's maximum advertised leverage ratio automatically.",
              "Only your used margin requirement.",
            ],
            correctIndex: 0,
            explanation: "Stop loss distance and position volume determine trade risk; leverage only governs margin collateral.",
          },
        ],
      },
    ],
  },
  {
    id: "book-technical-analysis",
    category: "Technical Analysis",
    title: "Market Structure, Zones & Multi-Timeframe Mapping",
    subtitle: "Reading swing progression, horizontal zones, dynamic trendlines, fakeouts, and top-down hierarchy.",
    estimatedMinutes: 40,
    sources: [
      { name: "John J. Murphy — Technical Analysis of the Financial Markets (foundational principles)", scope: "Support/resistance polarity, trendlines, and multi-timeframe principles." },
      { name: "Charles Dow / Dow Theory Market Principles", scope: "Higher-high/higher-low trend structure definition." },
    ],
    chapters: [
      {
        id: "ch-ta-1",
        bookId: "book-technical-analysis",
        number: 1,
        title: "Structural Swing Architecture & Support/Resistance Zones",
        subtopics: ["HH/HL & LH/LL Cycles", "Protected Swings", "Zone Width vs. Exact Lines", "Role-Reversal Polarity"],
        simpleExplanation:
          "Uptrends advance through Higher Highs and Higher Lows while downtrends decline through Lower Highs and Lower Lows; key horizontal bands repeatedly attract reactions and flip polarity once broken.",
        detailedExample:
          "On H4 GBP/USD, price rallies from 1.2500 to 1.2620 (HH), pulls back to 1.2550 (HL), and rallies to 1.2700 (new HH). As long as price holds above 1.2550 on closes, bullish structure remains intact. Once a clean H4 body closes below 1.2550, a Change of Character alerts analysts that sellers have broken the prior protected Higher Low.",
        formulas: [
          { name: "Trend Continuation Check", expression: "Bullish Intact ⇔ Close > Protected HL ; Bearish Intact ⇔ Close < Protected LH", note: "Applies on the controlling chart timeframe." },
        ],
        diagramType: "market-structure",
        diagramCaption: "Swing High/Low sequence and structural break invalidation.",
        definitions: [
          { term: "Polarity Flip", meaning: "Former resistance acting as support after decisive upward acceptance (and vice versa)." },
          { term: "Protected Low", meaning: "The Higher Low responsible for launching the latest Higher High." },
        ],
        revisionNotes: [
          "Draw support and resistance as zones capturing bodies and wicks—not brittle 1-pip lines.",
          "An individual candlestick pattern inside opposing higher-timeframe structure is low-probability.",
        ],
        chapterQuestions: [
          {
            prompt: "In an uptrend making HH → HL → HH, what breaks the bullish swing structure?",
            options: [
              "A decisive close below the most recent Higher Low (HL).",
              "A minor pullback that stops well above the prior Higher Low.",
              "A single small Doji candle.",
            ],
            correctIndex: 0,
            explanation: "Closing beneath the protected Higher Low marks the first structural failure of the uptrend.",
          },
        ],
      },
      {
        id: "ch-ta-2",
        bookId: "book-technical-analysis",
        number: 2,
        title: "Breakouts, Fakeouts & Top-Down Timeframe Confluence",
        subtopics: ["Close Acceptance vs. Wick Spikes", "Bull & Bear Traps", "Timeframe Hierarchy Ratios", "Supply/Demand Imbalance"],
        simpleExplanation:
          "True breakouts close and hold beyond boundaries; false breakouts pierce briefly to trigger resting orders before snapping back. Multi-timeframe mapping aligns macro bias with precise timing.",
        detailedExample:
          "Daily EUR/USD trends downward toward 1.0750 support while M15 prints a brief upward bounce into H1 supply at 1.0830. Rather than buying the M15 noise against D1/H4 bearish structure, top-down alignment waits for rejection at 1.0830 aligned with the higher trend.",
        formulas: [
          { name: "Timeframe Scaling Rule", expression: "HTF : MTF : LTF ≈ 4×–6× step ratio (e.g., D1 → H4 → H1 or H4 → H1 → M15)", note: "Prevents conflicting signals from adjacent frames." },
        ],
        diagramType: "mtf-alignment",
        diagramCaption: "Top-down alignment funnel preventing lower-timeframe tunnel vision.",
        definitions: [
          { term: "Acceptance", meaning: "Price holding and printing full candle closes beyond a broken boundary." },
        ],
        revisionNotes: [
          "Always verify there is clean R:R room before the nearest higher-timeframe obstacle.",
        ],
        chapterQuestions: [
          {
            prompt: "Which timeframe step ratio provides clear separation without losing context?",
            options: ["Roughly 4× to 6× per step (e.g., Daily → H4 → H1).", "1-minute → 2-minute → 3-minute.", "Monthly → 1-minute directly."],
            correctIndex: 0,
            explanation: "4×–6× scaling avoids noisy overlap while keeping structural context clear.",
          },
        ],
      },
    ],
  },
  {
    id: "book-price-action",
    category: "Price Action Trading",
    title: "Order Flow Reading, Liquidity & Confirmation",
    subtitle: "Interpreting raw candle behavior, liquidity pools, pullbacks, and structured entry triggers.",
    estimatedMinutes: 30,
    sources: [
      { name: "Al Brooks / Bob Volman Price Action Frameworks (conceptual market behavior)", scope: "Bar-by-bar supply/demand pressure, pullbacks, and failed breakouts." },
    ],
    chapters: [
      {
        id: "ch-pa-1",
        bookId: "book-price-action",
        number: 1,
        title: "Liquidity Sweeps, Pullbacks & Retest Confirmation",
        subtopics: ["Equal High/Low Pools", "Sweep vs. Breakout", "Pullback Momentum Decay", "Touch vs. Confirmation Entries"],
        simpleExplanation:
          "Stop-loss clusters above obvious highs and below obvious lows attract brief sweeps; waiting for candle-close reclaim or break-and-retest filters traps.",
        detailedExample:
          "If two clean swing lows sit at 1.0800, sell-stops rest at 1.0794–1.0798. A sudden London-open dip to 1.0792 that closes H1 back at 1.0809 leaves a long lower rejection wick—trapping late breakout shorts while offering clear invalidation below 1.0792.",
        formulas: [
          { name: "Retest Quality Check", expression: "Pullback Retracement < 50%–61.8% of Impulse + Small Corrective Candles", note: "Sharp 90% snapbacks warn of reversal instead of pullback." },
        ],
        diagramType: "liquidity-sweep",
        diagramCaption: "Liquidity excursion below equal lows followed by rapid structural reclaim.",
        definitions: [
          { term: "Confirmation Entry", meaning: "Entering only after price prints an objective rejection close or micro-structure break at a pre-marked zone." },
        ],
        revisionNotes: [
          "Touch limit entries risk catching falling knives; confirmation closes trade slightly worse price for sharper selectivity.",
        ],
        chapterQuestions: [
          {
            prompt: "What distinguishes a shallow healthy pullback from aggressive counter-trend reversal?",
            options: [
              "Small, overlapping corrective candles stalling before the protected swing level.",
              "Huge opposing Marubozu candles slicing straight through prior swing points.",
              "Zero spread widening.",
            ],
            correctIndex: 0,
            explanation: "Corrective pullbacks lack impulsive displacement against the trend.",
          },
        ],
      },
    ],
  },
  {
    id: "book-candlesticks",
    category: "Candlestick Charting Techniques",
    title: "Single, Double & Triple Candlestick Psychology",
    subtitle: "OHLC reading, multi-bar blending, structural context, and failure conditions across 19 classic formations.",
    estimatedMinutes: 45,
    sources: [
      { name: "Steve Nison — Japanese Candlestick Charting Techniques (educational taxonomy)", scope: "Standard definitions of Doji, Hammer, Engulfing, Morning/Evening Star, and confirmation principles." },
      { name: "Thomas Bulkowski — Encyclopedia of Candlestick Charts (behavioral caveats)", scope: "Recognition that standalone candlesticks fail frequently without trend/level context." },
    ],
    chapters: [
      {
        id: "ch-cs-1",
        bookId: "book-candlesticks",
        number: 1,
        title: "Body Dominance, Wick Rejection & Multi-Bar Blending",
        subtopics: ["Body-to-Range Ratio", "Wick Asymmetry", "2-Bar & 3-Bar Blending", "Why Location Beats Pattern Shape"],
        simpleExplanation:
          "Any 2-bar or 3-bar candlestick pattern mathematically compresses into one single higher-timeframe candle; understanding buyer/seller shift eliminates blind pattern memorization.",
        detailedExample:
          "Blend a bearish H1 bar (Open 1.0900, Close 1.0860, Low 1.0858) with an immediate Bullish Engulfing H1 bar (Open 1.0860, High 1.0908, Close 1.0904): on the H2 chart, that pair appears as a single Dragonfly/Hammer rejection bar (Open 1.0900, Low 1.0858, High 1.0908, Close 1.0904).",
        formulas: [
          { name: "Body Ratio", expression: "Body % = (|Close − Open| ÷ (High − Low)) × 100", note: "<20% suggests balance/rejection; >70% signals strong initiative." },
        ],
        diagramType: "candlestick-formations",
        diagramCaption: "Blended multi-candle sequences revealing higher-timeframe rejection bars.",
        definitions: [
          { term: "Candle Blending", meaning: "Merging sequential bars using First Open, Highest High, Lowest Low, and Last Close." },
        ],
        revisionNotes: [
          "Never treat a candlestick formation as a guarantee—location at major S&R and follow-through confirmation are mandatory.",
        ],
        chapterQuestions: [
          {
            prompt: "What single factor matters MOST before acting on a Hammer or Shooting Star?",
            options: [
              "Whether it forms at a meaningful higher-timeframe support/resistance level after a clear swing, plus confirmation.",
              "Only whether the tiny body is green or red.",
              "Whether it forms inside tight mid-range chop.",
            ],
            correctIndex: 0,
            explanation: "Context and confirmation separate significant rejections from random intra-range wicks.",
          },
        ],
      },
    ],
  },
  {
    id: "book-chart-patterns",
    category: "Chart Pattern Analysis",
    title: "Reversal, Continuation & Compression Formations",
    subtitle: "Necklines, triangle apices, flagpoles, wedges, measured objectives, and pattern busting.",
    estimatedMinutes: 35,
    sources: [
      { name: "Edwards & Magee — Technical Analysis of Stock Trends (classical pattern definitions)", scope: "Head & Shoulders, Double/Triple Tops, Triangles, Flags, Wedges, Rectangles." },
    ],
    chapters: [
      {
        id: "ch-cp-1",
        bookId: "book-chart-patterns",
        number: 1,
        title: "Neckline Confirmations, Compression & Failed Patterns",
        subtopics: ["Reversal Neckline Discipline", "Continuation Flagpoles", "Rising/Falling Wedge Decay", "Pattern Failure Traps"],
        simpleExplanation:
          "Classical chart patterns classify either structural transitions (H&S, Double Tops/Bottoms) or volatility compression before expansion (Triangles, Flags, Wedges, Rectangles).",
        detailedExample:
          "A Head & Shoulders measured objective projects vertical distance from Head peak to Neckline downward from the breakdown point. However, if a major Weekly demand zone sits halfway down, prudent analysts respect the structural barrier rather than blindly holding for geometric projection.",
        formulas: [
          { name: "Measured Move Projection", expression: "Target ≈ Breakout Point ± Pattern Vertical Height", note: "Treated as a rough structural estimate, never a guarantee." },
        ],
        diagramType: "head-shoulders",
        diagramCaption: "Neckline breakdown trigger and measured height projection principle.",
        definitions: [
          { term: "Pattern Bust", meaning: "When a confirmed breakout fails quickly and reverses sharply past the opposite side of the pattern." },
        ],
        revisionNotes: [
          "Patterns are incomplete until the trigger boundary (neckline or triangle trendline) closes decisively.",
        ],
        chapterQuestions: [
          {
            prompt: "Why should measured pattern projections never override an opposing higher-timeframe support/resistance barrier?",
            options: [
              "Because live order flow respects structural supply/demand zones first, regardless of geometric height formulas.",
              "Because chart patterns have 100% completion accuracy.",
              "Because necklines cannot break.",
            ],
            correctIndex: 0,
            explanation: "Higher-timeframe barriers frequently cap or reverse moves before textbook targets finish.",
          },
        ],
      },
    ],
  },
  {
    id: "book-risk-management",
    category: "Risk Management",
    title: "Capital Preservation, Sizing & Drawdown Engineering",
    subtitle: "Dynamic lot sizing, R-multiples, drawdown recovery asymmetry, correlated exposure, and circuit breakers.",
    estimatedMinutes: 40,
    sources: [
      { name: "Van K. Tharp — Trade Your Way to Financial Freedom (R-multiple & sizing framework)", scope: "Position sizing mechanics and R-multiple evaluation." },
    ],
    chapters: [
      {
        id: "ch-rm-1",
        bookId: "book-risk-management",
        number: 1,
        title: "Dynamic Position Sizing & Asymmetric Drawdown Recovery",
        subtopics: ["Risk Capital Formula", "R-Multiple Standardization", "Correlation Stacking", "Drawdown Recovery Math"],
        simpleExplanation:
          "Fixed-fractional position sizing holds dollar/percentage risk steady across every setup by scaling lot size inversely to stop-loss distance—preventing big drawdowns that grow exponentially harder to recover.",
        detailedExample:
          "Account = $10,000, Max Risk = 1% ($100). Setup A has a 20-pip structural stop ($10/pip/lot) → 0.50 lots. Setup B has a 50-pip structural stop → 0.20 lots. Both setups risk the exact same $100 (1R), keeping portfolio variance controlled.",
        formulas: [
          { name: "Lot Size", expression: "Lots = (Equity × Risk%) ÷ (Stop Pips × Pip Value per 1.0 Lot)", note: "Always compute stop distance from chart invalidation first." },
          { name: "Recovery Gain %", expression: "Required Gain % = Drawdown % ÷ (1 − Drawdown %)", note: "50% loss requires 100% recovery gain." },
        ],
        diagramType: "drawdown-asymmetry",
        diagramCaption: "Nonlinear recovery curve illustrating why small drawdowns protect compounding.",
        definitions: [
          { term: "1R Risk Unit", meaning: "Pre-defined initial dollar loss if a position hits its hard stop-loss." },
        ],
        revisionNotes: [
          "Check pair correlations before opening multiple trades simultaneously.",
          "Never adjust a stop-loss further away once a trade is active.",
        ],
        chapterQuestions: [
          {
            prompt: "With $4,000 equity, 0.5% risk ($20), and a 40-pip stop on EUR/USD ($10/pip per standard lot), what lot size is correct?",
            options: ["0.05 lots", "0.50 lots", "0.20 lots"],
            correctIndex: 0,
            explanation: "$20 ÷ (40 × $10) = $20 ÷ $400 = 0.05 lots.",
          },
        ],
      },
    ],
  },
  {
    id: "book-psychology",
    category: "Trading Psychology",
    title: "Behavioral Finance & Process Discipline",
    subtitle: "Loss aversion, outcome vs. process grading, curing FOMO and revenge trading, and pre-trade routines.",
    estimatedMinutes: 30,
    sources: [
      { name: "Daniel Kahneman & Amos Tversky — Prospect Theory (behavioral economics foundation)", scope: "Loss aversion asymmetry in uncertain decision-making." },
      { name: "Mark Douglas — Trading in the Zone (probabilistic mindset concepts)", scope: "Sample-size thinking and detachment from single trade outcomes." },
    ],
    chapters: [
      {
        id: "ch-psy-1",
        bookId: "book-psychology",
        number: 1,
        title: "Conquering Loss Aversion, FOMO & Resulting Bias",
        subtopics: ["Prospect Theory Asymmetry", "Process Score vs. P&L", "Overtrading Triggers", "Pre-Session Checklists"],
        simpleExplanation:
          "Human intuition is wired to hate losses and crave certainty—causing traders to cut winners short, move stops wider, and chase candles unless structured checklists govern behavior.",
        detailedExample:
          "Suppose two traders both follow a 45% win-rate, 2.2R strategy. Trader A closes winners at +0.6R whenever anxious and refuses to accept -1R stops, flipping Expectancy negative. Trader B sizes small enough to stay calm and grades every trade on checklist compliance first.",
        formulas: [
          { name: "Process Compliance %", expression: "Compliance = (Rule-Aligned Trades ÷ Total Trades) × 100", note: "Target ≥90% process compliance before scaling demo size." },
        ],
        diagramType: "strategy-pipeline",
        diagramCaption: "Checklist-driven routine separating calm analysis from live candle emotion.",
        definitions: [
          { term: "Outcome / Resulting Bias", meaning: "Misjudging decision quality purely by whether one random trade happened to win or lose." },
        ],
        revisionNotes: [
          "If watching a live chart feels stressful, your position size is too large.",
          "Implement hard daily stop-trading limits after 2 consecutive losses or any rule breach.",
        ],
        chapterQuestions: [
          {
            prompt: "Why does Prospect Theory explain why inexperienced traders cut winners early yet hold losers too long?",
            options: [
              "Humans feel pain from realizing a loss roughly twice as strongly as pleasure from an equivalent gain, seeking certainty on winners and gambling on losers.",
              "Humans always prefer mathematical optimization instinctively.",
              "Losses do not affect human decision-making.",
            ],
            correctIndex: 0,
            explanation: "Loss aversion reverses optimal risk asymmetry unless disciplined rules intervene.",
          },
        ],
      },
    ],
  },
  {
    id: "book-mathematics",
    category: "Trading Mathematics",
    title: "Expectancy, Variance, Profit Factor & Risk of Ruin",
    subtitle: "Quantitative equations powering edge evaluation, compounding drag, and streak probability.",
    estimatedMinutes: 45,
    sources: [
      { name: "Ralph Vince — The Mathematics of Money Management (fractional sizing concepts)", scope: "Geometric growth, volatility drag, and optimal vs. fractional sizing risks." },
    ],
    chapters: [
      {
        id: "ch-math-1",
        bookId: "book-mathematics",
        number: 1,
        title: "Expected Value, Payoff Balance & Volatility Drag",
        subtopics: ["Expectancy Formula", "Break-Even Win Rate", "Profit Factor Mechanics", "Arithmetic vs. Geometric Returns"],
        simpleExplanation:
          "Profitability boils down to Expected Value per trade minus costs; win rate and payoff ratio work together, while wild variance erodes geometric compounding.",
        detailedExample:
          "System X wins 38% at +2.6R and loses 62% at -1.0R: EV = (0.38 × 2.6) − (0.62 × 1.0) = 0.988 − 0.620 = +0.368R per trade. Profit Factor = 0.988 ÷ 0.620 = 1.59. Over 100 trades at 1% risk, expected net R before compounding ≈ +36.8R (subject to real sequence variance).",
        formulas: [
          { name: "Expected Value (R)", expression: "EV = (W × AvgWinR) − ((1 − W) × AvgLossR)", note: "Must exceed spread/commission/slippage drag." },
          { name: "Break-Even Win Rate", expression: "W_be = 1 ÷ (1 + Payoff Ratio)", note: "Before transaction costs." },
          { name: "Profit Factor", expression: "PF = Gross Profits ÷ Gross Losses", note: ">1.0 indicates gross profitability." },
        ],
        diagramType: "expectancy-curve",
        diagramCaption: "Expectancy and break-even frontier mapping win rate against R-payoff.",
        definitions: [
          { term: "Volatility Drag", meaning: "Compounding reduction caused by swings: +30% followed by -30% equals -9% net, not 0%." },
        ],
        revisionNotes: [
          "Never evaluate win rate without average win/loss ratio.",
          "Test all math interactively using the 15 calculators in the Mathematical Trading tab.",
        ],
        chapterQuestions: [
          {
            prompt: "What is the minimum win rate (before costs) to break even if your average win is 1.5R and average loss is 1.0R?",
            options: ["40.0%", "50.0%", "25.0%"],
            correctIndex: 0,
            explanation: "1 ÷ (1 + 1.5) = 1 ÷ 2.5 = 0.40 (40%).",
          },
        ],
      },
    ],
  },
  {
    id: "book-strategy",
    category: "Strategy Development",
    title: "Systematic Rule Design & Regime Awareness",
    subtitle: "Translating market ideas into testable entry, exit, risk, and no-trade rulebooks.",
    estimatedMinutes: 35,
    sources: [
      { name: "Perry Kaufman — Trading Systems and Methods (system design principles)", scope: "Rule formalization, robustness over complexity, and market regime constraints." },
    ],
    chapters: [
      {
        id: "ch-st-1",
        bookId: "book-strategy",
        number: 1,
        title: "Hypothesis-Driven Rules & Strategy Boundaries",
        subtopics: ["Regime Classification", "Binary Entry Filters", "Exit Architecture", "Why Every Edge Fails Somewhere"],
        simpleExplanation:
          "A sound strategy pairs a clear structural hypothesis with unambiguous entry/exit/risk rules—and explicitly defines which market regimes to sit out.",
        detailedExample:
          "Trend Pullback Blueprint: 1) Regime = H4 HH/HL slope; 2) Location = prior broken swing zone; 3) Trigger = H1 bullish engulfing/hammer; 4) Filter = ≥1.8R room before next D1 resistance & spread <1.8 pips; 5) Invalidation = behind H1 swing low + buffer.",
        formulas: [
          { name: "Net Opportunity Check", expression: "Net R = (Target Distance − Spread) ÷ (Stop Distance + Spread)", note: "Filters cramped trades automatically." },
        ],
        diagramType: "strategy-pipeline",
        diagramCaption: "End-to-end rule pipeline eliminating mid-session improvisation.",
        definitions: [
          { term: "Regime Filter", meaning: "Rule distinguishing trending vs. ranging vs. chaotic conditions." },
        ],
        revisionNotes: [
          "Simpler structural rules generalize better than tuned multi-indicator combinations.",
        ],
        chapterQuestions: [
          {
            prompt: "Why do strategies tuned solely on indicators often degrade suddenly when market volatility shifts?",
            options: [
              "Fixed indicator parameters overfit one historical volatility regime without adapting to structural context.",
              "Indicators never change values.",
              "Central banks delete trendlines.",
            ],
            correctIndex: 0,
            explanation: "Parameter tuning without structural regime awareness breaks across volatility transitions.",
          },
        ],
      },
    ],
  },
  {
    id: "book-backtesting",
    category: "Backtesting and Statistics",
    title: "Empirical Validation, Monte Carlo & Overfitting Defense",
    subtitle: "Blind bar-replay protocols, out-of-sample testing, cost adjustments, and sequence-risk stress testing.",
    estimatedMinutes: 35,
    sources: [
      { name: "Robert Pardo — The Evaluation and Optimization of Trading Strategies (validation principles)", scope: "In-sample vs. out-of-sample separation and curve-fitting prevention." },
    ],
    chapters: [
      {
        id: "ch-bt-1",
        bookId: "book-backtesting",
        number: 1,
        title: "Avoiding Look-Ahead Bias, Overfitting & Sequence Surprises",
        subtopics: ["In-Sample vs. Out-of-Sample", "Cost & Slippage Penalties", "Monte Carlo Resampling", "Demo Forward Audit"],
        simpleExplanation:
          "True testing hides future candles, subtracts realistic spreads/slippage, reserves untouched out-of-sample periods, and reshuffles results via Monte Carlo to anticipate worst-case streaks.",
        detailedExample:
          "A strategy logged 80 bar-replay trades yielding +28R and -7R worst single sequence. Running 1,000 Monte Carlo shuffles reveals that random re-ordering produces -13R drawdowns in 5% of paths—warning the student to size at 0.5%–1% rather than 3%.",
        formulas: [
          { name: "Cost-Adjusted Expectancy", expression: "EV_net = EV_gross − (Avg Spread + Commission + Slippage in R)", note: "Gross backtests without costs are misleading." },
        ],
        diagramType: "monte-carlo-fan",
        diagramCaption: "Monte Carlo dispersion envelope quantifying sequence drawdown risk.",
        definitions: [
          { term: "Out-of-Sample (OOS)", meaning: "Historical period held untouched during rule creation, used solely for unbiased validation." },
        ],
        revisionNotes: [
          "Never trust a backtest with zero transaction cost assumptions or tiny sample sizes (<30 trades).",
        ],
        chapterQuestions: [
          {
            prompt: "What happens if you keep adding extra filters to a strategy solely to make historical backtest equity smoother?",
            options: [
              "You risk overfitting past noise, reducing live/out-of-sample reliability.",
              "You guarantee higher future profits.",
              "You remove market risk permanently.",
            ],
            correctIndex: 0,
            explanation: "Excessive filtering usually fits historical coincidences rather than durable market mechanics.",
          },
        ],
      },
    ],
  },
];
