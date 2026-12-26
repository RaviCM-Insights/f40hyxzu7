export type DiagramKind =
  | "currency-quote"
  | "bid-ask-spread"
  | "sessions-overlap"
  | "ohlc-anatomy"
  | "candlestick-formations"
  | "support-resistance"
  | "trendline"
  | "market-structure"
  | "fakeout"
  | "supply-demand"
  | "mtf-alignment"
  | "head-shoulders"
  | "inv-head-shoulders"
  | "double-top-bottom"
  | "triple-top-bottom"
  | "triangle-pattern"
  | "flag-pennant"
  | "wedge-pattern"
  | "rectangle-range"
  | "liquidity-sweep"
  | "pullback-retest"
  | "risk-reward-bar"
  | "drawdown-asymmetry"
  | "expectancy-curve"
  | "monte-carlo-fan"
  | "strategy-pipeline"
  | "none";

export interface RoadmapTopic {
  id: string;
  levelId: string;
  title: string;
  simpleExplanation: string;
  detailedExplanation: string;
  practicalExample: string;
  diagramType: DiagramKind;
  diagramCaption?: string;
  terminology: { term: string; definition: string }[];
  commonMistakes: string[];
  practiceQuestions: { prompt: string; answerGuide: string }[];
  knowledgeTest: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
}

export interface RoadmapLevel {
  id: string;
  number: number;
  title: string;
  summary: string;
  topics: RoadmapTopic[];
}

export const ROADMAP_LEVELS_1_TO_5: RoadmapLevel[] = [
  {
    id: "level-1",
    number: 1,
    title: "Trading Fundamentals",
    summary: "Core mechanics of foreign exchange markets, pricing, position units, leverage, costs, and liquidity sessions.",
    topics: [
      {
        id: "l1-financial-trading",
        levelId: "level-1",
        title: "What is financial trading?",
        simpleExplanation:
          "Financial trading is buying or selling financial instruments—like currencies, equities, or commodities—to profit from price changes while taking calculated risk.",
        detailedExplanation:
          "Unlike long-term buy-and-hold investing, trading focuses on shorter-to-medium horizons driven by supply, demand, liquidity, and macroeconomic repricing. Every transaction has two sides: someone willing to sell at the ask and someone willing to buy at the bid. Because markets price in expectations continuously, no outcome is guaranteed and transaction costs (spread, commission, slippage) start every trade slightly negative.",
        practicalExample:
          "If a trader expects the Euro to strengthen against the US Dollar ahead of European inflation data, they buy EUR/USD. If price rises more than the spread cost, the position gains value; if the Euro weakens, the position loses value until exited.",
        diagramType: "bid-ask-spread",
        diagramCaption: "Conceptual mechanics of market execution across bid and ask quotes.",
        terminology: [
          { term: "Liquidity", definition: "How easily an asset can be bought or sold near the current price without major slippage." },
          { term: "Volatility", definition: "The magnitude and speed of price fluctuations over a given time window." },
        ],
        commonMistakes: [
          "Confusing financial trading with guaranteed income or gambling without risk rules.",
          "Ignoring transaction costs and slippage when evaluating trade viability.",
        ],
        practiceQuestions: [
          {
            prompt: "Why does almost every newly opened spot trade start slightly negative in unrealized P&L?",
            answerGuide: "Because you buy at the higher ask price and would immediately liquidate at the lower bid price—the spread difference.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which statement accurately describes financial trading?",
            options: [
              "It involves taking calculated directional risk around supply, demand, and price expectations while managing downside.",
              "It guarantees consistent daily profits once you learn chart indicators.",
              "It has zero transaction costs if you trade currencies.",
            ],
            correctIndex: 0,
            explanation: "Trading manages probabilistic outcomes and costs; no strategy eliminates risk.",
          },
          {
            prompt: "What must always be present for a trade to execute?",
            options: [
              "A matching counterparty willing to take the opposite side at the quoted price.",
              "A confirmed trendline breakout on a 5-minute chart.",
              "Maximum account leverage.",
            ],
            correctIndex: 0,
            explanation: "Every buyer requires a seller and every seller requires a buyer.",
          },
        ],
      },
      {
        id: "l1-intro-forex",
        levelId: "level-1",
        title: "Introduction to Forex",
        simpleExplanation:
          "Forex (foreign exchange) is the global decentralized market where one country's currency is exchanged for another's, operating 24 hours a day across business days.",
        detailedExplanation:
          "Spot Forex trades over-the-counter (OTC) across interconnected banks, liquidity providers, corporations, central banks, and retail participants rather than a single centralized exchange. According to the Bank for International Settlements (BIS) Triennial Central Bank Survey, FX is the largest financial market globally by daily turnover. Currencies are driven by interest rate differentials, inflation, capital flows, and risk sentiment.",
        practicalExample:
          "A European manufacturer converting USD revenue back into EUR participates in the same underlying FX flow that moves EUR/USD alongside institutional speculators.",
        diagramType: "sessions-overlap",
        diagramCaption: "24-hour OTC flow transitioning from Sydney/Tokyo into London and New York.",
        terminology: [
          { term: "OTC (Over-the-Counter)", definition: "Decentralized trading conducted directly across a network of dealers and liquidity hubs rather than one exchange floor." },
          { term: "Spot FX", definition: "Currency exchange priced for standard near-term settlement (typically T+2 business days)." },
        ],
        commonMistakes: [
          "Assuming 24/5 market hours mean every hour has equal liquidity and tight spreads.",
          "Treating FX quotes as isolated lines instead of relative strength between two economies.",
        ],
        practiceQuestions: [
          {
            prompt: "Why do major Forex pairs typically behave differently during the Sydney rollover hour versus the London–New York overlap?",
            answerGuide: "Institutional order flow is thinnest at rollover (wider spreads, erratic wicks) and deepest during the London–NY overlap.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "How is the spot Forex market structured?",
            options: [
              "As a decentralized global over-the-counter (OTC) network operating 24 hours on weekdays.",
              "As a single physical stock exchange located only in London.",
              "As a weekend-only cryptocurrency ledger.",
            ],
            correctIndex: 0,
            explanation: "Spot FX operates as an OTC interbank and electronic dealer network across global time zones.",
          },
        ],
      },
      {
        id: "l1-currency-pairs",
        levelId: "level-1",
        title: "Currency pairs",
        simpleExplanation:
          "Because you cannot value a currency in isolation, Forex always quotes currencies in pairs—measuring the value of one currency against another.",
        detailedExplanation:
          "Buying a currency pair simultaneously means buying the first currency and selling the second. Conversely, selling the pair means selling the first currency and buying the second. Standardized three-letter ISO 4217 codes (such as EUR, USD, GBP, JPY, CHF, AUD, CAD, NZD) identify each currency.",
        practicalExample:
          "If USD/JPY trades at 150.00, 1 US Dollar exchanges for 150.00 Japanese Yen. If the quote moves to 151.00, the Dollar strengthened relative to the Yen.",
        diagramType: "currency-quote",
        diagramCaption: "Anatomy of a currency pair quote showing relative exchange value.",
        terminology: [
          { term: "ISO 4217 Code", definition: "Three-letter international standard code identifying a currency (e.g., USD, EUR, JPY)." },
          { term: "Cross Pair", definition: "A currency pair that does not include the US Dollar (e.g., EUR/GBP)." },
        ],
        commonMistakes: [
          "Forgetting that a pair rising can result either from the first currency strengthening OR the second currency weakening.",
        ],
        practiceQuestions: [
          {
            prompt: "If GBP/USD drops from 1.2700 to 1.2600, which currency appreciated?",
            answerGuide: "The US Dollar (quote currency) appreciated relative to the British Pound, because 1 GBP now buys fewer USD.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "If USD/CAD rises from 1.3500 to 1.3650, what happened?",
            options: [
              "USD strengthened relative to CAD (1 USD now buys more CAD).",
              "CAD strengthened relative to USD.",
              "Both currencies stayed completely unchanged.",
            ],
            correctIndex: 0,
            explanation: "A rising pair means the base currency (USD) increased in value relative to the quote currency (CAD).",
          },
        ],
      },
      {
        id: "l1-base-quote",
        levelId: "level-1",
        title: "Base and quote currencies",
        simpleExplanation:
          "The first currency in a pair is the base currency (always 1 unit); the second is the quote (or counter) currency showing how much it costs to buy 1 base unit.",
        detailedExplanation:
          "In EUR/USD = 1.0850, EUR is the base currency and USD is the quote currency. The exchange rate answers: 'How many units of the quote currency equal 1 unit of the base currency?' Pip values and profit/loss initially accrue in the quote currency before converting to your account currency.",
        practicalExample:
          "In GBP/JPY = 192.40, 1 British Pound equals 192.40 Japanese Yen. Profit or loss on GBP/JPY is generated in JPY and converted into your account currency (e.g., USD).",
        diagramType: "currency-quote",
        diagramCaption: "Base currency (left) priced in units of the quote currency (right).",
        terminology: [
          { term: "Base Currency", definition: "The first currency listed in a pair; represents 1 standardized unit being bought or sold." },
          { term: "Quote Currency", definition: "The second currency listed; prices 1 unit of the base currency and determines raw P&L denomination." },
        ],
        commonMistakes: [
          "Assuming every Forex pair has a fixed $10/pip value on 1 standard lot regardless of quote currency.",
        ],
        practiceQuestions: [
          {
            prompt: "In AUD/CHF, which currency is P&L natively earned in before account conversion?",
            answerGuide: "CHF (Swiss Franc), because it is the quote currency.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "In EUR/GBP = 0.8550, which statement is true?",
            options: [
              "EUR is the base currency and GBP is the quote currency (1 EUR = 0.8550 GBP).",
              "GBP is the base currency and EUR is the quote currency.",
              "Both are base currencies.",
            ],
            correctIndex: 0,
            explanation: "The left currency is always the base (1 unit), priced in the right currency (quote).",
          },
        ],
      },
      {
        id: "l1-major-minor-exotic",
        levelId: "level-1",
        title: "Major, minor and exotic pairs",
        simpleExplanation:
          "Majors pair USD with major liquid currencies; minors (crosses) pair major non-USD currencies; exotics pair a major currency with an emerging-market currency.",
        detailedExplanation:
          "The seven primary majors (EUR/USD, USD/JPY, GBP/USD, USD/CHF, AUD/USD, USD/CAD, NZD/USD) carry the deepest liquidity and tightest spreads. Minors such as EUR/GBP or GBP/JPY have slightly wider spreads and distinct volatility profiles. Exotic pairs (like USD/TRY or EUR/ZAR) often exhibit wide spreads, sharp gaps, and higher overnight financing costs—making them unsuitable for tight-stop beginner strategies.",
        practicalExample:
          "A 10-pip stop-loss might face a 0.8-pip spread on EUR/USD (8% of stop risk) versus a 25-pip spread on an exotic pair (making tight technical setups mathematically impractical).",
        diagramType: "bid-ask-spread",
        diagramCaption: "Spread width expands markedly from majors to crosses and exotic pairs.",
        terminology: [
          { term: "Major Pair", definition: "Most heavily traded pairs pairing USD against EUR, JPY, GBP, CHF, AUD, CAD, or NZD." },
          { term: "Exotic Pair", definition: "A major currency paired with a thinner emerging-market or smaller-economy currency." },
        ],
        commonMistakes: [
          "Applying the exact same stop-loss size and lot risk to GBP/JPY or an exotic pair as EUR/USD without checking spread and ADR.",
        ],
        practiceQuestions: [
          {
            prompt: "Why do beginners generally start studying EUR/USD or USD/JPY instead of exotic pairs?",
            answerGuide: "Tighter spreads, deeper liquidity, cleaner technical follow-through, and lower cost drag per trade.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which of the following is classified as a Minor (Cross) pair?",
            options: ["EUR/GBP", "EUR/USD", "USD/TRY"],
            correctIndex: 0,
            explanation: "EUR/GBP pairs two major currencies without the US Dollar, making it a minor/cross pair.",
          },
        ],
      },
      {
        id: "l1-pips-pipettes",
        levelId: "level-1",
        title: "Pips and pipettes",
        simpleExplanation:
          "A pip is the standard smallest whole unit of price change in Forex (usually the 4th decimal place, or 2nd decimal place for JPY pairs); a pipette is one-tenth of a pip.",
        detailedExplanation:
          "For non-JPY pairs like EUR/USD quoted to 5 decimals (e.g., 1.08524), the 4th decimal ('2') is the pip (0.0001) and the 5th decimal ('4') is the pipette (0.00001). For JPY pairs like USD/JPY quoted to 3 decimals (e.g., 150.256), the 2nd decimal ('5') is the pip (0.01) and the 3rd decimal ('6') is the pipette (0.001).",
        practicalExample:
          "If EUR/USD moves from 1.08500 to 1.08655, the price moved 15.5 pips (155 pipettes).",
        diagramType: "currency-quote",
        diagramCaption: "Decimal placement of pips (4th decimal / 2nd for JPY) and fractional pipettes.",
        terminology: [
          { term: "Pip (Percentage in Point)", definition: "Standardized unit of exchange-rate movement (0.0001 for most pairs, 0.01 for JPY pairs)." },
          { term: "Pipette", definition: "Fractional tenth of a pip (5th decimal for standard pairs, 3rd decimal for JPY pairs)." },
        ],
        commonMistakes: [
          "Confusing pipettes with whole pips and miscalculating stop-loss distance by 10×.",
        ],
        practiceQuestions: [
          {
            prompt: "How many pips is a move on USD/JPY from 149.200 to 149.650?",
            answerGuide: "45 pips (0.45 / 0.01 = 45).",
          },
        ],
        knowledgeTest: [
          {
            prompt: "On GBP/USD moving from 1.26105 to 1.26355, how many pips did price move?",
            options: ["25 pips", "250 pips", "2.5 pips"],
            correctIndex: 0,
            explanation: "0.00250 divided by 0.0001 equals 25.0 pips.",
          },
        ],
      },
      {
        id: "l1-spread-commission",
        levelId: "level-1",
        title: "Spread and commission",
        simpleExplanation:
          "Spread is the gap between buy (ask) and sell (bid) prices; commission is an explicit per-lot fee. Both reduce net returns on every trade.",
        detailedExplanation:
          "Brokers/dealers recover execution costs either through a wider spread (spread-only pricing) or raw interbank-style spreads plus a fixed round-turn commission per lot. Spreads are not fixed permanently—they widen sharply during Asian rollover (22:00 UTC), high-impact news releases, and thin liquidity. Strategies with tiny profit targets suffer disproportionately from spread/commission drag.",
        practicalExample:
          "If your strategy averages +12 pips on wins and -10 pips on losses, a 2-pip effective round-turn cost (spread + commission) turns a +12 win into +10 and a -10 loss into -12.",
        diagramType: "bid-ask-spread",
        diagramCaption: "How spread acts as an immediate cost hurdle upon entry.",
        terminology: [
          { term: "Spread", definition: "Ask price minus Bid price, measured in pips." },
          { term: "Round-Turn Commission", definition: "Combined fee charged for opening and closing a position." },
          { term: "Slippage", definition: "Difference between expected order fill price and actual execution price during fast or illiquid markets." },
        ],
        commonMistakes: [
          "Backtesting a tight scalping rule with zero spread/commission assumptions.",
          "Holding tight stops through midnight rollover when spreads temporarily spike.",
        ],
        practiceQuestions: [
          {
            prompt: "Why does a 1.5-pip spread matter much more on a 6-pip stop-loss than on a 60-pip stop-loss?",
            answerGuide: "On a 6-pip stop, 1.5 pips consumes 25% of risk immediately; on a 60-pip stop, it is 2.5%.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "When are Forex spreads most likely to widen unexpectedly?",
            options: [
              "During daily market rollover and high-impact macroeconomic news releases.",
              "During peak London–New York normal session overlap with no news.",
              "Never; spreads are legally frozen.",
            ],
            correctIndex: 0,
            explanation: "Liquidity providers pull resting quotes during rollover and breaking news, widening bid-ask spreads.",
          },
        ],
      },
      {
        id: "l1-bid-ask",
        levelId: "level-1",
        title: "Bid and ask price",
        simpleExplanation:
          "The Ask is the higher price at which you buy; the Bid is the lower price at which you sell.",
        detailedExplanation:
          "Every FX quote shows two prices: Bid (left/lower) and Ask (right/higher). Standard candlestick charts usually plot Bid prices by default. That creates a critical subtlety: a long position enters at the Ask and closes at the Bid; a short position enters at the Bid and closes at the Ask. Therefore, a short trade's stop-loss or take-profit triggers based on the Ask price—meaning a short stop can be filled even if the visible Bid candle chart never quite touched that line!",
        practicalExample:
          "If EUR/USD Bid is 1.0850 and Ask is 1.0852 (2-pip spread), a short stop-loss placed at 1.0860 triggers when the Bid reaches 1.0858 because the Ask has hit 1.0860.",
        diagramType: "bid-ask-spread",
        diagramCaption: "Buy orders execute at Ask; Sell orders execute at Bid.",
        terminology: [
          { term: "Bid Price", definition: "Highest price buyers/dealers are currently offering to buy the base currency (the price you sell at)." },
          { term: "Ask (Offer) Price", definition: "Lowest price sellers/dealers are currently asking to sell the base currency (the price you buy at)." },
        ],
        commonMistakes: [
          "Forgetting to add spread buffer above short stop-losses and wondering why a stop got triggered slightly below the line on a Bid-only chart.",
        ],
        practiceQuestions: [
          {
            prompt: "On a Bid-only chart, why should you add spread padding above a resistance level for a short stop-loss?",
            answerGuide: "Because closing a short trade requires buying back at the Ask price, which sits higher than the plotted Bid candle.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which price is used to close an open SHORT position?",
            options: ["The Ask price", "The Bid price", "Yesterday's closing price"],
            correctIndex: 0,
            explanation: "Closing a short requires buying back the position, which executes at the Ask.",
          },
        ],
      },
      {
        id: "l1-lot-sizes",
        levelId: "level-1",
        title: "Lot sizes",
        simpleExplanation:
          "Lot size measures trade volume in standardized currency units: Standard (100,000), Mini (10,000), Micro (1,000), and Nano (100).",
        detailedExplanation:
          "In Forex, 1.00 Standard Lot equals 100,000 units of the base currency; 0.10 Mini Lot = 10,000 units; 0.01 Micro Lot = 1,000 units. On USD-quoted pairs like EUR/USD, 1 Standard Lot moves roughly $10 per pip, 0.10 Mini Lot ~$1 per pip, and 0.01 Micro Lot ~$0.10 per pip. Proper traders calculate lot size dynamically from stop-loss distance and risk budget—never by picking a random fixed lot size.",
        practicalExample:
          "If a $2,000 account risks 1% ($20) with a 25-pip stop on EUR/USD, exact sizing requires $20 / (25 × $10) = 0.08 lots (8 micro lots), NOT a fixed 0.10 or 1.00 lot.",
        diagramType: "risk-reward-bar",
        diagramCaption: "Lot size scales inversely with stop-loss distance to keep dollar risk constant.",
        terminology: [
          { term: "Standard Lot (1.00)", definition: "100,000 units of the base currency (~$10/pip on USD-quoted pairs)." },
          { term: "Micro Lot (0.01)", definition: "1,000 units of the base currency (~$0.10/pip on USD-quoted pairs)." },
        ],
        commonMistakes: [
          "Trading the same lot size on every trade regardless of whether the stop is 10 pips or 80 pips.",
        ],
        practiceQuestions: [
          {
            prompt: "Roughly how much is 1 pip worth on 0.05 lots of EUR/USD?",
            answerGuide: "5 micro lots × ~$0.10/pip = ~$0.50 per pip.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "How many units of the base currency are in 0.10 lots (one mini lot)?",
            options: ["10,000 units", "100,000 units", "1,000 units"],
            correctIndex: 0,
            explanation: "1.00 lot = 100,000 units, so 0.10 lot = 10,000 units.",
          },
        ],
      },
      {
        id: "l1-leverage-margin",
        levelId: "level-1",
        title: "Leverage and margin",
        simpleExplanation:
          "Margin is the good-faith collateral locked to hold a position; leverage lets you control a larger notional value than your account balance—magnifying both gains and losses equally.",
        detailedExplanation:
          "With 1:30 leverage (3.33% margin requirement), controlling a $30,000 position requires $1,000 of used margin. Crucially, leverage does NOT dictate your risk if you size positions based on stop-loss distance—over-sizing lot volume does. Excessive effective leverage shrinks free margin, risking margin call or forced stop-out during routine volatility.",
        practicalExample:
          "A $1,000 account opening 1.00 standard lot on EUR/USD ($100,000+ notional) uses effective leverage >100:1. Just a 10-pip adverse tick loses $100 (10% of the entire account).",
        diagramType: "drawdown-asymmetry",
        diagramCaption: "How excessive effective leverage accelerates account drawdown.",
        terminology: [
          { term: "Used Margin", definition: "Account equity reserved as collateral for currently open positions." },
          { term: "Free Margin", definition: "Equity minus used margin; available to absorb drawdown or open positions." },
          { term: "Margin Level (%)", definition: "(Equity ÷ Used Margin) × 100. Dropping below broker threshold triggers stop-out." },
        ],
        commonMistakes: [
          "Equating high available leverage with permission to open huge lot sizes.",
          "Confusing margin requirement with maximum possible trade loss.",
        ],
        practiceQuestions: [
          {
            prompt: "If you open 0.05 lots with a 20-pip stop (1% risk on $1,000), does increasing broker max leverage from 1:30 to 1:500 change your $10 loss if stopped out?",
            answerGuide: "No—your dollar risk depends on lot size and stop distance, though higher max leverage tempts undisciplined traders to over-size.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "If your notional position size is $50,000 and your broker requires 2% margin (1:50 leverage), how much used margin is locked?",
            options: ["$1,000", "$500", "$2,500"],
            correctIndex: 0,
            explanation: "$50,000 × 2% (or $50,000 ÷ 50) = $1,000.",
          },
        ],
      },
      {
        id: "l1-trading-sessions",
        levelId: "level-1",
        title: "Trading sessions",
        simpleExplanation:
          "Forex activity rotates around four major financial centers—Sydney, Tokyo, London, and New York—creating distinct volume and volatility rhythms.",
        detailedExplanation:
          "London handles the largest share of global FX volume, and the London–New York overlap (typically 13:00–17:00 UTC depending on daylight savings) generally delivers the tightest spreads and strongest directional expansion. The Tokyo/Asian session often establishes tighter ranges that London later sweeps or breaks.",
        practicalExample:
          "Pairs like EUR/USD and GBP/USD typically show clearer breakout continuation during the London open and London–NY overlap than late Friday afternoon or Asian rollover.",
        diagramType: "sessions-overlap",
        diagramCaption: "Relative liquidity windows across Sydney, Tokyo, London, and New York sessions.",
        terminology: [
          { term: "London–NY Overlap", definition: "4-hour window where both European and North American desks are simultaneously active." },
          { term: "Asian Range", definition: "Overnight consolidation band often formed prior to European open liquidity." },
        ],
        commonMistakes: [
          "Expecting big breakout trends during quiet post-NY close rollover hours.",
          "Forgetting seasonal Daylight Saving Time shifts between UTC, London, and New York.",
        ],
        practiceQuestions: [
          {
            prompt: "Which two sessions overlap to produce the highest typical institutional FX volume?",
            answerGuide: "London and New York.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why do many traders study the Asian session high/low heading into the London open?",
            options: [
              "Asian ranges often compress liquidity that London order flow tests, sweeps, or breaks.",
              "Asian highs can never be broken during London.",
              "New York banks only trade during Tokyo lunch.",
            ],
            correctIndex: 0,
            explanation: "Transition from low-volume Asian trading into high-volume London trading frequently triggers range expansions or liquidity sweeps.",
          },
        ],
      },
    ],
  },
  {
    id: "level-2",
    number: 2,
    title: "Candlestick Fundamentals",
    summary: "How OHLC price data maps onto candlesticks, revealing buyer vs. seller pressure inside every bar.",
    topics: [
      {
        id: "l2-what-is-candlestick",
        levelId: "level-2",
        title: "What is a candlestick?",
        simpleExplanation:
          "A candlestick is a visual price bar summarizing all price battle within one chosen timeframe using four numbers: Open, High, Low, and Close.",
        detailedExplanation:
          "Originating from 18th-century Japanese rice trading and popularized globally by Steve Nison, candlesticks condense market psychology better than plain line charts (which show only closes). Each candle visually distinguishes net price progress (the rectangular real body) from rejected intraday extremes (the thin wicks/shadows).",
        practicalExample:
          "On a 1-hour (H1) chart, each candlestick summarizes 60 minutes of buying and selling. Switching to M15 breaks that exact 1-hour candle into four sequential 15-minute candles.",
        diagramType: "ohlc-anatomy",
        diagramCaption: "Standard bullish and bearish candlestick anatomical components.",
        terminology: [
          { term: "Real Body", definition: "The thick rectangular section spanning between the Open and Close." },
          { term: "Wick / Shadow", definition: "Thin lines extending above and below the body to the High and Low." },
        ],
        commonMistakes: [
          "Assuming a single candle holds predictive magic without checking timeframe or support/resistance context.",
        ],
        practiceQuestions: [
          {
            prompt: "Why does a candlestick convey more context than a basic closing-price line chart?",
            answerGuide: "It reveals intraday highs, lows, rejection wicks, and open-to-close conviction—not just final closes.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What information does a line chart omit that a candlestick displays?",
            options: [
              "Open, High, and Low prices (including rejection wicks and range size).",
              "The closing price.",
              "The timeframe axis.",
            ],
            correctIndex: 0,
            explanation: "Line charts normally connect only closing prices, hiding intraday volatility and wicks.",
          },
        ],
      },
      {
        id: "l2-ohlc",
        levelId: "level-2",
        title: "Open, high, low and close",
        simpleExplanation:
          "Open is the first price of the period, High is the highest traded price, Low is the lowest traded price, and Close is the final price when the period ends.",
        detailedExplanation:
          "Until a candle's timer expires, its High, Low, and Close remain fluid—meaning a bar that looks like a bullish engulfing 10 minutes into an H1 candle can collapse into an upper rejection wick by minute 60. This is why waiting for candle close confirmation avoids acting on unfinished intra-bar illusions.",
        practicalExample:
          "An H4 candle opens at 1.0800, dips to 1.0780 (Low), rallies to 1.0860 (High), and finishes at 1.0845 (Close)—creating a bullish body from 1.0800 to 1.0845 with a 20-pip lower wick and 15-pip upper wick.",
        diagramType: "ohlc-anatomy",
        diagramCaption: "Mapping OHLC points into body and upper/lower shadow geometry.",
        terminology: [
          { term: "OHLC", definition: "Abbreviation for Open, High, Low, Close—the four data points constructing each bar." },
          { term: "Candle Close", definition: "Final accepted price of the interval; only at close is the candle structure permanent." },
        ],
        commonMistakes: [
          "Trading a mid-candle breakout before the candle actually closes.",
        ],
        practiceQuestions: [
          {
            prompt: "If Open = 1.1000, High = 1.1050, Low = 1.0990, Close = 1.1010, how long is the upper wick?",
            answerGuide: "40 pips (High 1.1050 minus Close 1.1010 = 0.0040).",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why do disciplined price-action analysts wait for candle close before confirming a pattern?",
            options: [
              "Because an unclosed candle can still reverse completely before its period finishes.",
              "Because charts only update once a month.",
              "Because spreads disappear at candle close.",
            ],
            correctIndex: 0,
            explanation: "Live bars morph continuously until close; acting early risks entering false spikes.",
          },
        ],
      },
      {
        id: "l2-bullish-bearish",
        levelId: "level-2",
        title: "Bullish and bearish candles",
        simpleExplanation:
          "A candle is bullish when Close > Open (net upward gain) and bearish when Close < Open (net downward drop).",
        detailedExplanation:
          "Color conventions are customizable (commonly emerald/green or white for bullish; crimson/red or hollow dark for bearish). Size relative to recent candles matters as much as color: a giant bullish candle closing at its highs shows decisive demand, whereas a tiny bullish body with a huge upper wick shows buyers struggled to hold gains.",
        practicalExample:
          "Three small green candles drifting upward with long upper wicks often reflect weak corrective buying inside a larger bearish trend rather than healthy strength.",
        diagramType: "ohlc-anatomy",
        diagramCaption: "Comparison of Close > Open (bullish) versus Close < Open (bearish).",
        terminology: [
          { term: "Bullish Candle", definition: "Session where buyers pushed the closing price higher than the opening price." },
          { term: "Bearish Candle", definition: "Session where sellers pushed the closing price lower than the opening price." },
        ],
        commonMistakes: [
          "Assuming every green candle means strength without inspecting wick proportion and prior swing range.",
        ],
        practiceQuestions: [
          {
            prompt: "Can a candle be colored green (Close > Open) yet carry bearish warning clues?",
            answerGuide: "Yes—for instance, a green Shooting Star or Hanging Man at resistance with a large upper rejection wick.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "If Open = 1.2550 and Close = 1.2515, how is the candle classified?",
            options: ["Bearish (Close < Open)", "Bullish (Close > Open)", "Neutral Doji"],
            correctIndex: 0,
            explanation: "Price finished 35 pips below its opening level, forming a bearish real body.",
          },
        ],
      },
      {
        id: "l2-body-wicks",
        levelId: "level-2",
        title: "Candle body and wicks",
        simpleExplanation:
          "The body measures conviction and net progress; wicks reveal rejected prices where the opposing side pushed back.",
        detailedExplanation:
          "Compare body-to-range ratio: large bodies (>70% of total High-Low range) indicate directional initiative; small bodies with long wicks signal rejection or balance. A long lower wick at support means sellers tried pushing lower and failed; a long upper wick at resistance means buyers failed to sustain higher territory.",
        practicalExample:
          "If a 60-pip H1 candle has a 10-pip body near the bottom and a 48-pip upper wick at daily resistance, 80% of the upward attempt was rejected within the hour.",
        diagramType: "ohlc-anatomy",
        diagramCaption: "Conviction bodies vs. high-rejection upper and lower shadows.",
        terminology: [
          { term: "Rejection Wick", definition: "Extended shadow showing price probed a zone and reversed sharply before the close." },
          { term: "Range", definition: "Total distance from candle Low to candle High." },
        ],
        commonMistakes: [
          "Ignoring wicks when drawing support/resistance or evaluating exhaustion.",
        ],
        practiceQuestions: [
          {
            prompt: "What story does a 50-pip lower wick into a daily low tell you?",
            answerGuide: "Sellers breached or probed the low, triggering aggressive buy absorption that pushed price back up before close.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "A candle with a tiny body near the bottom and a very long upper wick primarily reveals:",
            options: [
              "Buyers pushed price up intraday, but sellers strongly rejected higher prices by the close.",
              "Unopposed buying strength from open to close.",
              "Zero market participation.",
            ],
            correctIndex: 0,
            explanation: "Long upper shadows indicate supply overcame earlier buying pressure.",
          },
        ],
      },
      {
        id: "l2-formations",
        levelId: "level-2",
        title: "Candle formations",
        simpleExplanation:
          "Candle formations reflect how sequences of momentum, pause, and rejection combine to tell a multi-bar story.",
        detailedExplanation:
          "Instead of memorizing names blindly, read formations by three phases: 1) Initiative (impulse expansion), 2) Compression/Indecision (tight bodies, inside bars, Dojis), and 3) Resolution (confirmation close breaking compression). Any 2-candle or 3-candle pattern on H1 is equivalent to a single combined candle on H2 or H3—teaching multi-bar blending eliminates rote memorization.",
        practicalExample:
          "Combining a bearish H1 candle + bullish engulfing H1 candle mathematically blends into a single H2 Hammer-like rejection bar!",
        diagramType: "candlestick-formations",
        diagramCaption: "How consecutive lower-timeframe bars blend into higher-timeframe rejection bars.",
        terminology: [
          { term: "Candle Blending", definition: "Combining two or more sequential candles using first Open, max High, min Low, and last Close." },
        ],
        commonMistakes: [
          "Memorizing 40 pattern names without understanding how multi-bar OHLC sequences blend.",
        ],
        practiceQuestions: [
          {
            prompt: "If you blend Bar 1 (Open 100, Close 80, Low 78) and Bar 2 (Open 80, Close 99, High 101), what single-bar shape emerges?",
            answerGuide: "Open 100, Close 99, Low 78, High 101—a classic Hammer/Dragonfly Doji rejection bar!",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What happens when you blend a strong bearish H1 bar with an immediate Bullish Engulfing H1 bar?",
            options: [
              "Together they form an H2 candle with a long lower wick and high close (Hammer-like rejection).",
              "They cancel out into zero volume.",
              "They create a Shooting Star.",
            ],
            correctIndex: 0,
            explanation: "First Open near top, lowest Low at bottom, last Close near top yields a Hammer-style rejection bar.",
          },
        ],
      },
      {
        id: "l2-single-double-triple",
        levelId: "level-2",
        title: "Single, double and triple candlestick patterns",
        simpleExplanation:
          "Candlestick setups fall into 1-bar (Hammer, Doji), 2-bar (Engulfing, Piercing), and 3-bar (Morning/Evening Star, Soldiers/Crows) families—all requiring location and confirmation.",
        detailedExplanation:
          "Single-candle patterns show immediate single-period rejection or balance; double-candle patterns show rapid shift between two sessions; triple-candle patterns capture a full transition from trend to pause to reversal. Every pattern only carries analytical weight at meaningful market levels and still fails routinely—use the interactive Candlestick Library for full 12-point breakdowns.",
        practicalExample:
          "A Morning Star forming on EUR/USD D1 at multi-month demand carries far higher structural context than the exact same shape on an M1 chart at midnight.",
        diagramType: "candlestick-formations",
        diagramCaption: "Progression from 1-bar rejection to 2-bar shift and 3-bar reversal.",
        terminology: [
          { term: "Confirmation Candle", definition: "Subsequent candle verifying directional follow-through after a signal candle." },
        ],
        commonMistakes: [
          "Trading patterns mid-range with zero nearby support/resistance.",
        ],
        practiceQuestions: [
          {
            prompt: "Explore the Candlestick Library section to test your recognition across all 19 single, double, and triple formations.",
            answerGuide: "Focus on location, wick/body ratio, confirmation close, and failure invalidation.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which pattern is a 3-candle bullish reversal formation?",
            options: ["Morning Star", "Shooting Star", "Dark Cloud Cover"],
            correctIndex: 0,
            explanation: "Morning Star consists of a bearish bar, an indecision star, and a strong bullish confirmation bar.",
          },
        ],
      },
    ],
  },
  {
    id: "level-3",
    number: 3,
    title: "Technical Analysis",
    summary: "Structural price frameworks: support/resistance zones, trendlines, HH/HL structure, liquidity traps, and multi-timeframe confluence.",
    topics: [
      {
        id: "l3-support-resistance",
        levelId: "level-3",
        title: "Support and resistance",
        simpleExplanation:
          "Support is a price zone where buying demand historically halted declines; resistance is a zone where selling supply historically capped rallies.",
        detailedExplanation:
          "Treat support and resistance as flexible horizontal ZONES rather than razor-thin single-pip lines, because institutional orders cluster across ranges. Key role reversal ('polarity') occurs when cleanly broken support flips into new resistance (or vice versa). The more times a level is tested in rapid succession without bouncing strongly, the weaker it can become as resting liquidity gets consumed.",
        practicalExample:
          "EUR/USD repeatedly stalls near 1.0900–1.0915 (resistance). Once a strong H4 candle closes decisively above 1.0915, pullbacks to 1.0905 often attract buyers testing role-reversal support.",
        diagramType: "support-resistance",
        diagramCaption: "Horizontal supply/demand zones and role-reversal polarity flip.",
        terminology: [
          { term: "Polarity / Role Reversal", definition: "Broken support functioning as future resistance, and broken resistance acting as future support." },
        ],
        commonMistakes: [
          "Drawing 25 cluttered lines across every minor wiggle instead of marking clean major swing zones.",
          "Assuming a level must hold forever; levels are areas to evaluate reactions, not brick walls.",
        ],
        practiceQuestions: [
          {
            prompt: "Why are support and resistance best drawn as shaded zones rather than 1-pip lines?",
            answerGuide: "Institutional orders sit across price bands, and spread/volatility noise causes slight overshoots and undershoots.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What is 'role reversal' (polarity) in technical analysis?",
            options: [
              "Prior broken resistance acting as new support (or broken support acting as resistance).",
              "Switching from demo to live trading.",
              "Reversing lot size mid-trade.",
            ],
            correctIndex: 0,
            explanation: "Once price breaks and accepts beyond a key zone, trapped traders and fresh participants frequently defend the flipped level.",
          },
        ],
      },
      {
        id: "l3-trendlines",
        levelId: "level-3",
        title: "Trendlines",
        simpleExplanation:
          "A trendline is an angled line connecting two or more ascending swing lows (uptrend) or descending swing highs (downtrend) to visualize momentum slope.",
        detailedExplanation:
          "An ascending trendline requires at least two clear higher swing lows (and gains validity on a third respected touch). Steep trendlines break quickly and signal unsustainable vertical speed; shallower trendlines align better with durable multi-day trends. Trendline breaks alone do not prove full trend reversal—often price simply shifts from steep momentum into consolidation or horizontal support.",
        practicalExample:
          "Connecting three higher lows on GBP/USD H4 creates an ascending trendline; if price breaks the line but holds above the prior horizontal Higher Low, structure remains intact.",
        diagramType: "trendline",
        diagramCaption: "Dynamic diagonal support connecting rising swing lows.",
        terminology: [
          { term: "Dynamic Support", definition: "Sloped price barrier (trendline or moving average) rising or falling with time." },
        ],
        commonMistakes: [
          "Forcing trendlines by cutting straight through candle bodies to make touches fit.",
          "Confusing a minor steep trendline break with an instant major trend reversal.",
        ],
        practiceQuestions: [
          {
            prompt: "How many swing points are needed to draw a trendline, and how many to validate it?",
            answerGuide: "Two points draw a tentative line; a third respected reaction validates its slope.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "How is a bullish ascending trendline properly drawn?",
            options: [
              "Connecting rising swing lows beneath price action.",
              "Connecting falling swing highs above price.",
              "Cutting through the middle of candle bodies randomly.",
            ],
            correctIndex: 0,
            explanation: "Uptrend lines sit below price action connecting progressive higher lows.",
          },
        ],
      },
      {
        id: "l3-market-structure",
        levelId: "level-3",
        title: "Market structure",
        simpleExplanation:
          "Market structure is the overarching skeleton of swing highs and lows showing whether buyers, sellers, or range equilibrium control the market.",
        detailedExplanation:
          "Every market exists in one of three structural states: Bullish Expansion (upward impulses + corrective pullbacks), Bearish Expansion (downward impulses + corrective bounces), or Consolidation/Range. Tracking structural breaks—Break of Structure (BOS, trend continuation) and Change of Character (CHoCH, first structural shift against the prior leg)—anchors every subsequent candlestick or pattern decision.",
        practicalExample:
          "Before looking for a Bullish Engulfing on M15, verify whether H4 market structure is trending upward or dumping into lower lows.",
        diagramType: "market-structure",
        diagramCaption: "Bullish sequence transitioning via structural swing breaks.",
        terminology: [
          { term: "BOS (Break of Structure)", definition: "Closing beyond a prior trend swing extreme in the direction of the prevailing trend." },
          { term: "CHoCH (Change of Character)", definition: "Breaking the most recent protected counter-swing, signaling potential structural shift." },
        ],
        commonMistakes: [
          "Micro-analyzing M1 noise without identifying the controlling H4/D1 swing structure.",
        ],
        practiceQuestions: [
          {
            prompt: "Why should structural direction be identified BEFORE inspecting individual candlestick patterns?",
            answerGuide: "Candlesticks gain meaning from structure; fading a strong higher-timeframe trend lowers probability.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What are the three foundational states of market structure?",
            options: [
              "Uptrend (bullish), Downtrend (bearish), and Consolidation (sideways range).",
              "Doji, Hammer, and Marubozu.",
              "Leverage, Margin, and Pip.",
            ],
            correctIndex: 0,
            explanation: "Price is always expanding upward, expanding downward, or balancing in a range.",
          },
        ],
      },
      {
        id: "l3-hh-ll",
        levelId: "level-3",
        title: "Higher highs and lower lows",
        simpleExplanation:
          "An uptrend prints Higher Highs (HH) and Higher Lows (HL); a downtrend prints Lower Highs (LH) and Lower Lows (LL).",
        detailedExplanation:
          "In a healthy uptrend, buyers push past the previous High (creating HH), pause for profit-taking, and step back in above the prior Low (creating HL). As long as price avoids closing cleanly below the most recent valid HL, the uptrend remains structurally intact. The reverse defines a downtrend: sellers break prior Lows (LL) while rallies stall below prior Highs (LH).",
        practicalExample:
          "If price forms HH → HL → HH, and then drops sharply through that last HL on a strong bearish close, the HH/HL uptrend sequence is broken.",
        diagramType: "market-structure",
        diagramCaption: "Sequential labeling of Higher Highs (HH) and Higher Lows (HL).",
        terminology: [
          { term: "Protected Swing", definition: "The HL (in an uptrend) or LH (in a downtrend) that caused the latest extreme; breaking it invalidates trend continuity." },
        ],
        commonMistakes: [
          "Counting tiny internal 1-candle wicks as major structural swing points.",
        ],
        practiceQuestions: [
          {
            prompt: "Which swing level must hold to keep an uptrend sequence valid?",
            answerGuide: "The most recent Higher Low (HL) that led to the newest Higher High.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which sequence characterizes an intact downtrend?",
            options: [
              "Lower Highs (LH) and Lower Lows (LL)",
              "Higher Highs (HH) and Higher Lows (HL)",
              "Equal Highs and Equal Lows only",
            ],
            correctIndex: 0,
            explanation: "Downtrends advance via progressive Lower Lows interrupted by Lower High pullbacks.",
          },
        ],
      },
      {
        id: "l3-breakouts-false",
        levelId: "level-3",
        title: "Breakouts and false breakouts",
        simpleExplanation:
          "A true breakout accepts and holds beyond a key boundary; a false breakout ('fakeout') briefly pierces the boundary, traps breakout orders, and snaps back inside.",
        detailedExplanation:
          "Retail stop-loss and breakout orders cluster neatly just beyond obvious highs and lows. When price pokes through resistance without follow-through and closes back beneath the ceiling, breakout buyers are forced to liquidate—fueling a sharp reverse move. Distinguishing real breakouts requires inspecting candle close acceptance, follow-through displacement, and retest hold.",
        practicalExample:
          "Price spikes 12 pips above a 3-day range ceiling during London open, leaves a long upper wick, and closes H1 back inside the range—a classic fakeout trap.",
        diagramType: "fakeout",
        diagramCaption: "True breakout with retest acceptance vs. failed spike returning inside range.",
        terminology: [
          { term: "Fakeout / Bull Trap", definition: "Temporary push beyond resistance that fails to hold, trapping breakout buyers." },
          { term: "Acceptance", definition: "Multiple closes or sustained trading outside a broken boundary." },
        ],
        commonMistakes: [
          "Placing blind buy-stop orders 1 pip above obvious resistance without waiting for candle close or retest.",
        ],
        practiceQuestions: [
          {
            prompt: "Why do false breakouts often move rapidly in the opposite direction?",
            answerGuide: "Trapped breakout traders liquidate their losing positions at the same time counter-trend participants enter.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which clue best separates a valid breakout from a false breakout?",
            options: [
              "Decisive candle close beyond the level followed by support holding on retest rather than immediate wick snapback.",
              "A single tiny 1-minute spike during Asian rollover.",
              "Zero pullback ever occurring.",
            ],
            correctIndex: 0,
            explanation: "Sustained close acceptance and holding retests reduce fakeout vulnerability.",
          },
        ],
      },
      {
        id: "l3-supply-demand",
        levelId: "level-3",
        title: "Supply and demand",
        simpleExplanation:
          "Supply zones are origin areas where heavy institutional selling caused sharp drops; demand zones are origin areas where heavy buying launched sharp rallies.",
        detailedExplanation:
          "While classic S&R tracks horizontal historical touches, supply and demand zoning focuses on imbalance—specifically tight base consolidation followed by an explosive departure ('Rally-Base-Rally', 'Drop-Base-Drop', 'Rally-Base-Drop', 'Drop-Base-Rally'). Unfilled resting orders may react when price revisits the base for the first time ('fresh zone').",
        practicalExample:
          "Price consolidates tightly for two H1 candles at 1.0800–1.0815 before surging 90 pips upward. That origin base marks a fresh demand zone to watch on the first revisit.",
        diagramType: "supply-demand",
        diagramCaption: "Imbalance origin base launching explosive departure and reaction on first return.",
        terminology: [
          { term: "Imbalance Departure", definition: "Wide directional candles leaving a narrow base, indicating excess orders on one side." },
          { term: "Mitigated / Tested Zone", definition: "A zone price has already returned to once or more, consuming part of the resting orders." },
        ],
        commonMistakes: [
          "Marking every minor pause as a supply/demand zone without requiring explosive departure or structural break.",
        ],
        practiceQuestions: [
          {
            prompt: "Why is a 'fresh' (untested) demand zone generally prioritized over a zone touched four times?",
            answerGuide: "Each revisit absorbs remaining resting buy orders; repeated hits deplete unfilled demand.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What visually characterizes a high-imbalance demand origin?",
            options: [
              "A compact base followed by strong impulsive bullish displacement leaving the zone.",
              "Slow choppy sideways drift with no departure.",
              "Repeated Dojis with zero directional expansion.",
            ],
            correctIndex: 0,
            explanation: "Strong imbalance is visible as crisp departure candles breaking out from a tight origin.",
          },
        ],
      },
      {
        id: "l3-mtf",
        levelId: "level-3",
        title: "Multiple timeframe analysis",
        simpleExplanation:
          "Top-down analysis reads higher timeframes (D1/H4) for big trend and key zones, and lower timeframes (H1/M15) for refined structure and timing.",
        detailedExplanation:
          "A chart pattern on M15 means little if it crashes straight into an opposing Daily resistance level. Top-down workflow typically pairs 2–3 timeframes separated by roughly 4×–6× steps (e.g., Daily → H4 → H1, or H4 → H1 → M15). Higher timeframes define bias and major targets; execution timeframes refine entry triggers and tighten invalidation responsibly.",
        practicalExample:
          "Daily chart shows an uptrend pulling back into Weekly/Daily support. Dropping to H1 lets the student wait for a clean Higher Low + Bullish Engulfing aligned with the Daily bias.",
        diagramType: "mtf-alignment",
        diagramCaption: "Top-down alignment: Macro Bias (D1) → Key Zone (H4) → Execution Timing (H1/M15).",
        terminology: [
          { term: "Top-Down Analysis", definition: "Studying charts from highest relevant timeframe down to execution timeframe." },
          { term: "Timeframe Conflict", definition: "When lower-timeframe entry signals oppose immediate higher-timeframe barriers." },
        ],
        commonMistakes: [
          "Flipping blindly between 7 different timeframes until finding one that supports a bias.",
        ],
        practiceQuestions: [
          {
            prompt: "If H4 shows strong overhead resistance 10 pips away, should you take an M5 bullish breakout right beneath it?",
            answerGuide: "Generally no—reward room is capped right into higher-timeframe supply, creating poor R:R.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "In top-down multi-timeframe analysis, what is the primary job of the higher timeframe (e.g., Daily/H4)?",
            options: [
              "Defining overall directional bias, structural boundaries, and major support/resistance.",
              "Executing 1-pip scalps blindly.",
              "Eliminating the need for stop-losses.",
            ],
            correctIndex: 0,
            explanation: "Higher timeframes establish the macro map and major barriers; lower timeframes time entries inside that map.",
          },
        ],
      },
    ],
  },
  {
    id: "level-4",
    number: 4,
    title: "Chart Patterns",
    summary: "Classical multi-bar reversal and continuation price structures, neckline mechanics, measured targets, and failure modes.",
    topics: [
      {
        id: "l4-head-shoulders",
        levelId: "level-4",
        title: "Head and shoulders",
        simpleExplanation:
          "A bearish reversal pattern with three peaks—Left Shoulder, higher Head, and lower Right Shoulder—resting above a connecting support 'neckline'.",
        detailedExplanation:
          "Head & Shoulders captures failing bullish structure: price makes a peak (Left Shoulder), pushes higher (Head), then fails to reach a new high on the third attempt (Right Shoulder = Lower High). Confirmation occurs ONLY when price closes decisively beneath the neckline connecting the two intermediate troughs. Measured target estimates project neckline-to-head vertical height downward from the break, though prior support may intervene.",
        practicalExample:
          "After rallying from 1.0700 to 1.1000, EUR/USD prints Left Shoulder 1.0950, Head 1.1020, Right Shoulder 1.0940 with neckline at 1.0880. A breakdown close below 1.0880 confirms the structural shift.",
        diagramType: "head-shoulders",
        diagramCaption: "Left Shoulder, Head, Right Shoulder, Neckline, and breakdown retest.",
        terminology: [
          { term: "Neckline", definition: "Support line linking the two swing lows on either side of the Head." },
        ],
        commonMistakes: [
          "Shorting on the Right Shoulder BEFORE the neckline actually breaks—often getting squeezed if price turns into a cup-and-handle or continuation.",
        ],
        practiceQuestions: [
          {
            prompt: "Why must traders wait for a neckline break before confirming a Head & Shoulders reversal?",
            answerGuide: "Until the neckline breaks, the uptrend's Higher Low structure is technically unbroken.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What confirms completion of a Head and Shoulders pattern?",
            options: [
              "A decisive breakdown close below the neckline support.",
              "Just forming the Left Shoulder.",
              "Price making a higher peak after the Right Shoulder.",
            ],
            correctIndex: 0,
            explanation: "Neckline breakdown validates the structural transition to Lower High + Lower Low.",
          },
        ],
      },
      {
        id: "l4-inv-head-shoulders",
        levelId: "level-4",
        title: "Inverse head and shoulders",
        simpleExplanation:
          "The bullish mirror of Head & Shoulders: three troughs (Left Shoulder, deeper Head, higher Right Shoulder) breaking upward through a resistance neckline.",
        detailedExplanation:
          "Forms after a downtrend as selling loses follow-through: the Right Shoulder prints a Higher Low, shifting buyer strength before clearing the neckline resistance. Traders either watch for the neckline breakout close or the classic pullback retest of the broken neckline.",
        practicalExample:
          "Following a multi-week decline, USD/CAD carves Left Shoulder 1.3350, Head 1.3280, Right Shoulder 1.3340; an H4 close above the 1.3420 neckline signals bullish transition.",
        diagramType: "inv-head-shoulders",
        diagramCaption: "Three troughs transitioning from Lower Low to Higher Low + neckline breakout.",
        terminology: [
          { term: "Neckline Retest", definition: "Pullback back down onto broken neckline resistance acting as new support." },
        ],
        commonMistakes: [
          "Assuming vertical measured targets hit cleanly without checking major higher-timeframe resistance overhead.",
        ],
        practiceQuestions: [
          {
            prompt: "What bullish structural clue does the Right Shoulder of an Inverse H&S represent?",
            answerGuide: "A Higher Low—showing sellers failed to push price back to the Head's extreme.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "In an Inverse Head and Shoulders, how does the Right Shoulder compare to the Head?",
            options: [
              "The Right Shoulder trough sits higher than the Head trough (forming a Higher Low).",
              "The Right Shoulder must drop far below the Head.",
              "There is no neckline.",
            ],
            correctIndex: 0,
            explanation: "Higher trough on the Right Shoulder reflects weakening selling pressure.",
          },
        ],
      },
      {
        id: "l4-double-top-bottom",
        levelId: "level-4",
        title: "Double top and bottom",
        simpleExplanation:
          "Double Top ('M') tests resistance twice before breaking support; Double Bottom ('W') tests support twice before breaking resistance.",
        detailedExplanation:
          "Like H&S, a Double Top is NOT confirmed simply because price touched a prior high twice—at the second peak, price is simply consolidating at resistance! Confirmation happens only when price breaks below the intervening valley ('neckline'). Double Bottoms confirm only upon breaking above the intermediate peak.",
        practicalExample:
          "If GBP/USD stalls twice at 1.2800 with a valley at 1.2710, an 'M' top triggers only on a decisive close beneath 1.2710.",
        diagramType: "double-top-bottom",
        diagramCaption: "M-Top neckline breakdown and W-Bottom neckline breakout.",
        terminology: [
          { term: "Intervening Valley / Peak", definition: "The midpoint swing between the two twin tests that serves as the confirmation trigger." },
        ],
        commonMistakes: [
          "Calling every two equal highs a Double Top without neckline confirmation—many become flat-top breakouts upward.",
        ],
        practiceQuestions: [
          {
            prompt: "At what exact point is a Double Bottom pattern confirmed?",
            answerGuide: "When price breaks and closes above the center peak separating the two bottoms.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why is shorting at the second touch of a potential Double Top risky without confirmation?",
            options: [
              "Price has not yet broken the intervening support valley and may still break out upward.",
              "Double Tops guarantee instant drops every time.",
              "Support valleys never break.",
            ],
            correctIndex: 0,
            explanation: "Twin peaks before a neckline break are still structurally bullish/ranging until support gives way.",
          },
        ],
      },
      {
        id: "l4-triple-top-bottom",
        levelId: "level-4",
        title: "Triple top and bottom",
        simpleExplanation:
          "Price tests the same resistance or support ceiling/floor three times before finally breaking the opposite range boundary.",
        detailedExplanation:
          "Triple Tops/Bottoms are rarer and resemble tight rectangles until the breakout occurs. Be careful: if each bounce away from resistance grows progressively shallower (ascending lows into horizontal resistance), the pattern is actually building buying pressure for an UPWARD breakout rather than a Triple Top reversal!",
        practicalExample:
          "Three rejections at 1.1000 with full retracements back to 1.0900 followed by a clean close under 1.0900 confirms a Triple Top breakdown.",
        diagramType: "triple-top-bottom",
        diagramCaption: "Three barrier tests resolving through the opposite boundary.",
        terminology: [
          { term: "Range Compression", definition: "Tightening bounces toward a barrier, often warning of breakout buildup rather than reversal." },
        ],
        commonMistakes: [
          "Confusing ascending triangle buildup beneath resistance with a bearish Triple Top.",
        ],
        practiceQuestions: [
          {
            prompt: "If price hits resistance 3 times while forming higher lows each time, is that more likely a Triple Top or Ascending Triangle?",
            answerGuide: "Ascending Triangle—rising lows signal buyers absorbing supply.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What must break to confirm a Triple Bottom reversal?",
            options: [
              "Resistance above the intervening swing highs.",
              "Support below the three bottoms.",
              "A 5-period moving average only.",
            ],
            correctIndex: 0,
            explanation: "Breaking above the resistance ceiling confirms buyers won the three-test accumulation.",
          },
        ],
      },
      {
        id: "l4-triangles",
        levelId: "level-4",
        title: "Triangles",
        simpleExplanation:
          "Converging trendlines squeeze price into shrinking swings (Ascending, Descending, or Symmetrical) before volatility expands on breakout.",
        detailedExplanation:
          "Triangles reflect volatility compression. Ascending Triangles combine flat resistance with rising lows (bullish pressure); Descending Triangles combine flat support with falling highs (bearish pressure); Symmetrical Triangles compress both highs and lows and can break either way, though they often continue the prior trend. Beware premature breakouts near the tight apex where liquidity thins.",
        practicalExample:
          "An Ascending Triangle under 1.2750 resistance with higher lows at 1.2660, 1.2690, and 1.2720 breaks cleanly on an H1 close above 1.2750.",
        diagramType: "triangle-pattern",
        diagramCaption: "Ascending, Descending, and Symmetrical volatility compression.",
        terminology: [
          { term: "Triangle Apex", definition: "Point where upper and lower converging lines intersect; breakouts ideally occur 60%–80% into the pattern." },
        ],
        commonMistakes: [
          "Entering inside a tightening triangle before breakout direction is confirmed.",
        ],
        practiceQuestions: [
          {
            prompt: "Why do breakouts right at the very tip (apex) of a triangle often chop sideways?",
            answerGuide: "Compression energy dissipates into drift rather than impulsive order-flow release.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which triangle pairs flat horizontal resistance with rising swing lows?",
            options: ["Ascending Triangle", "Descending Triangle", "Expanding Wedge"],
            correctIndex: 0,
            explanation: "Ascending Triangles show buyers stepping up earlier on each dip against a fixed ceiling.",
          },
        ],
      },
      {
        id: "l4-flags-pennants",
        levelId: "level-4",
        title: "Flags and pennants",
        simpleExplanation:
          "Brief, tight counter-trend pauses (Flags = parallel channel, Pennants = tiny symmetrical triangle) following a sharp impulsive 'flagpole' move.",
        detailedExplanation:
          "Flags and pennants are classic trend-continuation patterns. A healthy flag retraces shallowly (often under 38.2% of the flagpole) on shrinking candle ranges, showing profit-taking without aggressive counter-trend selling. If the pullback drags too deep or takes far longer than the impulse, continuation odds decay.",
        practicalExample:
          "EUR/USD surges 80 pips in two H1 candles (flagpole), drifts gently down 20 pips inside a compact downward channel for five hours, then breaks above the upper flag boundary.",
        diagramType: "flag-pennant",
        diagramCaption: "Impulse flagpole → tight corrective Flag/Pennant → continuation breakout.",
        terminology: [
          { term: "Flagpole", definition: "Strong initial impulse move preceding the tight continuation pause." },
        ],
        commonMistakes: [
          "Labeling a wide, chaotic 70% retracement as a bullish flag.",
        ],
        practiceQuestions: [
          {
            prompt: "What happens to the probability of a bull flag if the pullback erases 80% of the flagpole?",
            answerGuide: "It stops behaving like shallow continuation consolidation and suggests deeper supply or reversal.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What visually distinguishes a Pennant from a Flag?",
            options: [
              "A Flag forms a small parallel channel, whereas a Pennant converges into a small symmetrical triangle.",
              "Flags never follow an impulse move.",
              "Pennants are always 100 candles wide.",
            ],
            correctIndex: 0,
            explanation: "Flags have parallel trend boundaries; pennants have converging micro-trendlines.",
          },
        ],
      },
      {
        id: "l4-wedges",
        levelId: "level-4",
        title: "Wedges",
        simpleExplanation:
          "Wedges feature two converging lines BOTH sloping in the same direction: Rising Wedges slope up (often break down) and Falling Wedges slope down (often break up).",
        detailedExplanation:
          "Because both lines slope together while narrowing, momentum is visibly decaying in the direction of the slope. A Rising Wedge shows buyers struggling to make meaningful new highs above prior highs while lows keep creeping up—frequently resolving downward. A Falling Wedge shows sellers making progressively weaker new lows—often resolving upward.",
        practicalExample:
          "After an uptrend, price grinds slowly higher inside narrowing rising lines; when sellers break the lower wedge trendline with displacement, trapped longs accelerate the drop.",
        diagramType: "wedge-pattern",
        diagramCaption: "Rising Wedge (bearish exhaustion) and Falling Wedge (bullish compression).",
        terminology: [
          { term: "Momentum Decay", definition: "Shrinking incremental progress on consecutive swing highs or lows inside a slanted wedge." },
        ],
        commonMistakes: [
          "Confusing a Rising Wedge with an upward channel (a channel has parallel lines; a wedge narrows).",
        ],
        practiceQuestions: [
          {
            prompt: "Why does a Falling Wedge frequently break upward even though price is drifting downward inside it?",
            answerGuide: "Each push to a new low travels less distance before bouncing, revealing waning selling conviction.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "How do the boundary lines of a Rising Wedge behave?",
            options: [
              "Both support and resistance slope upward and converge toward one another.",
              "One is flat horizontal and one slopes down.",
              "They diverge apart vertically.",
            ],
            correctIndex: 0,
            explanation: "Wedges are defined by two converging lines sloping in the same direction.",
          },
        ],
      },
      {
        id: "l4-rectangles",
        levelId: "level-4",
        title: "Rectangles",
        simpleExplanation:
          "A Rectangle is a horizontal trading range bounded by parallel support and resistance levels where buyers and sellers are temporarily balanced.",
        detailedExplanation:
          "Rectangles represent accumulation or distribution phases. Traders study two distinct disciplines here: mean-reversion fading at the range extremes (only when boundaries are wide enough after spread costs) OR waiting for a decisive breakout and retest outside the rectangle. Mid-range entries have poor R:R because targets to either edge are small.",
        practicalExample:
          "USD/JPY oscillates between 148.00 support and 149.20 resistance for four days before closing H4 cleanly above 149.20 and retesting 149.20 as support.",
        diagramType: "rectangle-range",
        diagramCaption: "Horizontal equilibrium range resolving via clean boundary breakout.",
        terminology: [
          { term: "Equilibrium Range", definition: "Sideways zone where supply and demand temporarily match around fair value." },
        ],
        commonMistakes: [
          "Entering trades dead-center inside the 50% equilibrium middle of a rectangle.",
        ],
        practiceQuestions: [
          {
            prompt: "Why is entering inside the middle 30% of a sideways rectangle statistically unattractive?",
            answerGuide: "Your stop still sits outside the range edge while your target to the opposite edge is far away or obstructed—ruining R:R.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Where are the highest-clarity price-action reference points inside a Rectangle?",
            options: [
              "At the upper resistance edge, lower support edge, or confirmed breakout retest outside the box.",
              "Exactly at the 50% center line regardless of candle behavior.",
              "Only on weekend gaps.",
            ],
            correctIndex: 0,
            explanation: "Edges define clear invalidation and liquidity reactions; the center is low-edge chop.",
          },
        ],
      },
    ],
  },
  {
    id: "level-5",
    number: 5,
    title: "Price Action",
    summary: "Reading raw order flow, liquidity sweeps, rejections, pullbacks, retests, and confirmation rules without indicator clutter.",
    topics: [
      {
        id: "l5-market-behaviour",
        levelId: "level-5",
        title: "Market behaviour",
        simpleExplanation:
          "Price action studies raw candle movement over time to infer where buyers or sellers are aggressive, defensive, or trapped.",
        detailedExplanation:
          "Markets cycle constantly between balance (ranges) and imbalance (trends). Indicators lag behind price because they mathematically average past closes; pure price action reads the primary source—price speed, candle size, wick rejection, and structural swing reactions—while avoiding overfitting lagging oscillators.",
        practicalExample:
          "Noticing bearish candles shrinking from 45 pips to 12 pips while approaching daily support reveals slowing selling momentum well before a moving average crossover reacts.",
        diagramType: "market-structure",
        diagramCaption: "Alternating phases of directional expansion and range balance.",
        terminology: [
          { term: "Price Action", definition: "Analysis of unadorned price movement, candles, and structure over time." },
        ],
        commonMistakes: [
          "Stacking 6 redundant oscillators over price and missing obvious candle shrinkage or rejection.",
        ],
        practiceQuestions: [
          {
            prompt: "Why do indicators generally react later than raw candlestick and structural reading?",
            answerGuide: "Indicators are mathematical transformations of historical prices, whereas price action observes live closes directly.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What are the two alternating rhythmic regimes of market behavior?",
            options: [
              "Balance (consolidation/range) and Imbalance (trending expansion).",
              "Zero spread and infinite spread.",
              "Only upward movement.",
            ],
            correctIndex: 0,
            explanation: "Price balances around fair value, then expands impulsively to seek new fair value.",
          },
        ],
      },
      {
        id: "l5-liquidity",
        levelId: "level-5",
        title: "Liquidity concepts",
        simpleExplanation:
          "Liquidity sits where large pools of resting stop-losses and breakout orders accumulate—typically just above obvious swing highs and below swing lows.",
        detailedExplanation:
          "Large participants need counterparties to fill sizable orders without terrible slippage. Clusters of buy-stops above equal highs (or sell-stops below equal lows) provide dense counterparties. When price quickly spikes through an obvious high, triggers stops, and snaps back inside ('liquidity sweep'), it often fuels directional moves toward the opposite pool of liquidity.",
        practicalExample:
          "Two clean equal lows form on EUR/USD at 1.0800. Price pokes to 1.0792, triggers sell-stops, prints a Bullish Hammer closing at 1.0808, then rallies toward opposing buy-side liquidity.",
        diagramType: "liquidity-sweep",
        diagramCaption: "Equal lows liquidity pool swept briefly before rapid structural reclaim.",
        terminology: [
          { term: "Buy-Side / Sell-Side Liquidity", definition: "Resting buy orders above highs (short stops/breakouts) or sell orders below lows (long stops/breakouts)." },
          { term: "Liquidity Sweep", definition: "Rapid excursion beyond an obvious swing extreme followed by immediate reclaim back inside." },
        ],
        commonMistakes: [
          "Placing your own stop-loss blindly right on an obvious equal high/low without buffer or structural confirmation.",
          "Calling EVERY breakout a 'stop hunt' when price actually accepts and trends away.",
        ],
        practiceQuestions: [
          {
            prompt: "How do you tell a liquidity sweep apart from a genuine breakdown?",
            answerGuide: "A sweep rejects back inside the range quickly on the close; a genuine breakdown closes and holds outside.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Where do retail stop-loss pools most commonly cluster on price charts?",
            options: [
              "Just beyond obvious equal highs, equal lows, and clean range boundaries.",
              "Randomly inside mid-candle noise.",
              "Only on indicator crossovers.",
            ],
            correctIndex: 0,
            explanation: "Visible structural highs and lows naturally attract stop and breakout orders.",
          },
        ],
      },
      {
        id: "l5-rejection-breakout",
        levelId: "level-5",
        title: "Rejection and breakout",
        simpleExplanation:
          "Price interacts with every key level in one of two ways: Rejection (bouncing off with wicks/engulfing) or Breakout (closing cleanly through and holding).",
        detailedExplanation:
          "Rather than guessing whether a zone will hold or break in advance, wait to read the reaction at the zone. Rejection shows strong opposing defense (wicks, engulfing back inside); Breakout shows absorption of the barrier (full-bodied close beyond + shallow hold). Reacting to confirmed evidence removes prediction bias.",
        practicalExample:
          "At 1.2700 resistance: if H1 prints a Shooting Star closing at 1.2682, read rejection; if H1 prints a full candle closing at 1.2725, stop looking for shorts and evaluate breakout retests.",
        diagramType: "fakeout",
        diagramCaption: "Contrasting candle close acceptance (breakout) vs. snapback wick (rejection).",
        terminology: [
          { term: "Reaction vs. Prediction", definition: "Waiting for candle close behavior at a level instead of guessing beforehand." },
        ],
        commonMistakes: [
          "Marrying a directional bias and ignoring clear breakout acceptance against your idea.",
        ],
        practiceQuestions: [
          {
            prompt: "If you planned to short a resistance zone, but an H4 Marubozu closes well above it, what should you do?",
            answerGuide: "Cancel the short idea—evidence shifted from rejection to breakout acceptance.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What are the only two analytical outcomes when price reaches a major structural zone?",
            options: [
              "Rejection back away from the zone, or clean Breakout acceptance through it.",
              "Guaranteed 500-pip trend every time.",
              "Market closure.",
            ],
            correctIndex: 0,
            explanation: "Levels hold (rejection) or give way (breakout); traders read which occurs rather than guessing.",
          },
        ],
      },
      {
        id: "l5-pullbacks",
        levelId: "level-5",
        title: "Pullbacks",
        simpleExplanation:
          "A pullback is a temporary counter-trend retracement inside an active trend that offers a better risk-to-reward entry than chasing extended impulses.",
        detailedExplanation:
          "Healthy pullbacks exhibit smaller candles, overlapping ranges, and lower momentum compared to the prior impulse leg. Entering on a pullback toward a Higher Low or broken structure zone keeps stop-losses tight behind structural invalidation and expands potential R:R toward new highs.",
        practicalExample:
          "After GBP/USD rallies 120 pips, waiting for a slow 45-pip pullback into the prior breakout zone reduces stop distance from 120 pips to ~30 pips.",
        diagramType: "pullback-retest",
        diagramCaption: "Impulsive leg followed by calm corrective pullback into prior structure.",
        terminology: [
          { term: "Impulse vs. Correction", definition: "Strong directional leg with the trend versus slower, smaller counter-trend retracement." },
        ],
        commonMistakes: [
          "Entering aggressively at the peak of an overextended candle out of FOMO.",
          "Buying blindly into a pullback that is crashing straight down with giant bearish momentum.",
        ],
        practiceQuestions: [
          {
            prompt: "What differentiates a healthy pullback from a trend reversal in progress?",
            answerGuide: "Healthy pullbacks have gentler slope, smaller candles, and hold above the protected prior Higher Low.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why do pullback entries typically achieve better Risk-to-Reward than chasing breakouts late?",
            options: [
              "They place entry closer to structural invalidation (stop-loss), reducing stop distance.",
              "They remove spread completely.",
              "They eliminate losing trades.",
            ],
            correctIndex: 0,
            explanation: "Entering near support/structure shrinks stop distance relative to swing target.",
          },
        ],
      },
      {
        id: "l5-retests",
        levelId: "level-5",
        title: "Retests",
        simpleExplanation:
          "A retest occurs when price breaks out of a level, pulls back to touch the broken boundary from the other side, and confirms role reversal.",
        detailedExplanation:
          "Not every breakout gives a neat retest—strong news breakouts sometimes run without looking back. Still, waiting for a retest filters out most false breakouts because broken resistance must demonstrate it can now hold buyers as support before continuation.",
        practicalExample:
          "EUR/USD breaks above a 1.0900 ceiling, pulls back gently two hours later to 1.0902, prints a bullish Hammer, and resumes higher.",
        diagramType: "pullback-retest",
        diagramCaption: "Breakout → Pullback to broken zone → Confirmation bounce.",
        terminology: [
          { term: "Break-and-Retest", definition: "Two-step setup requiring structural breakout followed by successful defense of the flipped level." },
        ],
        commonMistakes: [
          "Placing a blind limit order on the broken level even when price slices violently right back through it.",
        ],
        practiceQuestions: [
          {
            prompt: "What is the main trade-off of always waiting for a retest versus entering on breakout close?",
            answerGuide: "You avoid many fakeouts and get tighter stops, at the cost of missing runaway breakouts that never retest.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "During a bullish break-and-retest, what is price doing on the retest?",
            options: [
              "Returning to broken resistance to verify it now holds as support.",
              "Breaking back below the entire trend origin.",
              "Printing a Head and Shoulders top.",
            ],
            correctIndex: 0,
            explanation: "Successful retests prove buyers are defending the former ceiling.",
          },
        ],
      },
      {
        id: "l5-entry-confirmation",
        levelId: "level-5",
        title: "Entry confirmation",
        simpleExplanation:
          "Entry confirmation is objective evidence—such as a rejection close, engulfing shift, or lower-timeframe CHoCH—before committing capital.",
        detailedExplanation:
          "Touch entries (limit orders at a zone) risk catching falling knives if price ignores the level. Confirmation entries wait for buyers/sellers to prove willingness to defend the zone first. Confirmation trades slightly worse entry price for higher selectivity and clearer invalidation.",
        practicalExample:
          "Instead of buying blindly at 1.0800 support, wait for an H1 Bullish Engulfing or an M15 Break of Structure upward from 1.0800.",
        diagramType: "candlestick-formations",
        diagramCaption: "Waiting for close confirmation rather than blind touch guesses.",
        terminology: [
          { term: "Confirmation Trigger", definition: "Pre-defined price action condition required in your trading plan before entering." },
        ],
        commonMistakes: [
          "Changing confirmation rules on the fly out of impatience when afraid of missing a move.",
        ],
        practiceQuestions: [
          {
            prompt: "List two objective entry confirmations you can verify at a Higher Low zone.",
            answerGuide: "1) A clean bullish rejection/engulfing candle close on execution timeframe, or 2) a lower-timeframe Change of Character (CHoCH) upward.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What benefit does requiring confirmation before entry provide?",
            options: [
              "Filters out setups where price slices straight through a zone without reacting.",
              "Guarantees 100% winning trades.",
              "Makes stop-losses unnecessary.",
            ],
            correctIndex: 0,
            explanation: "Confirmation ensures opposing order flow actually showed up before risking capital.",
          },
        ],
      },
      {
        id: "l5-price-action-analysis",
        levelId: "level-5",
        title: "Price action analysis",
        simpleExplanation:
          "Complete price action analysis synthesizes Context (trend/range) → Location (key S&R/liquidity) → Signal (candle/pattern confirmation) → Risk Plan.",
        detailedExplanation:
          "Never evaluate a candle in isolation. Follow a fixed analytical funnel: 1) Higher-timeframe market structure & bias; 2) Major S&R, supply/demand, and liquidity pools; 3) Waiting for price to reach the level; 4) Reading momentum/candlestick confirmation; 5) Computing stop-loss, R:R, spread impact, and exact position size.",
        practicalExample:
          "Daily Uptrend (Context) + H4 Demand Zone (Location) + H1 Hammer Close (Signal) + 1% Risk Sizing & 2.5R Target (Risk Plan) = complete analytical thesis.",
        diagramType: "mtf-alignment",
        diagramCaption: "Four-step price action funnel: Structure → Location → Confirmation → Risk.",
        terminology: [
          { term: "Confluence", definition: "Multiple independent structural and price-action factors aligning at the same zone." },
        ],
        commonMistakes: [
          "Starting analysis from step 3 (candlestick shapes) instead of steps 1 and 2 (structure and key levels).",
        ],
        practiceQuestions: [
          {
            prompt: "Put these four steps in proper analytical order: Signal candle, Market structure, Position sizing, Key zone.",
            answerGuide: "Market structure → Key zone → Signal candle → Position sizing.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "In complete price action analysis, when should an entry signal candle be evaluated?",
            options: [
              "Only AFTER confirming higher-timeframe market structure and arrival at a key structural zone.",
              "Anywhere on the chart regardless of trend or levels.",
              "Before checking stop-loss distance or spread.",
            ],
            correctIndex: 0,
            explanation: "Context and location filter low-quality signals out before risk is evaluated.",
          },
        ],
      },
    ],
  },
];
