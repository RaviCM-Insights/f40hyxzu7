export interface OhlcBar {
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  highlight?: boolean;
  annotation?: string;
}

export interface CandlestickPattern {
  id: string;
  name: string;
  category: "single" | "double" | "triple";
  bias: "bullish" | "bearish" | "neutral";
  signalType: string;
  structure: string;
  formation: string;
  marketContext: string;
  confirmation: string;
  entryExitConcepts: string;
  stopLossPrinciple: string;
  failureConditions: string;
  commonMistakes: string[];
  anatomyCandles: OhlcBar[];
  chartExampleTitle: string;
  chartExampleNote: string;
  chartExampleCandles: OhlcBar[];
  practiceExercise: {
    prompt: string;
    bars: OhlcBar[];
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export const CANDLESTICK_PATTERNS: CandlestickPattern[] = [
  {
    id: "doji",
    name: "Doji",
    category: "single",
    bias: "neutral",
    signalType: "Indecision / Equilibrium",
    structure:
      "Open and close are virtually equal, producing a horizontal thin line or tiny body with visible upper and lower wicks.",
    formation:
      "Buyers pushed price higher and sellers pushed price lower during the session, yet neither side held control by the close, returning price near the opening level.",
    marketContext:
      "Most informative after an extended bullish or bearish swing into a higher-timeframe support or resistance level. Inside a tight sideways range, Dojis occur frequently and carry little standalone significance.",
    confirmation:
      "Wait for the subsequent candle to close decisively above the Doji high (bullish confirmation) or below the Doji low (bearish confirmation), ideally on above-average candle range.",
    entryExitConcepts:
      "Used as an alert candle rather than a blind entry trigger. Traders watch for break-and-close confirmation away from the key level, targeting the next opposing structural swing.",
    stopLossPrinciple:
      "If confirmation triggers, invalidation sits beyond the extreme wick of the Doji (plus spread/buffer) because reclaiming that extreme negates the rejection.",
    failureConditions:
      "Fails commonly during low-liquidity Asian ranges, ahead of major central bank releases where spreads widen, or when printed mid-trend with no nearby structural barrier.",
    commonMistakes: [
      "Assuming every Doji automatically reverses the prevailing trend.",
      "Trading a Doji inside choppy consolidation without waiting for a confirmation close.",
      "Ignoring the length of the upper and lower wicks (long-legged vs. tight range).",
    ],
    anatomyCandles: [{ label: "Doji", open: 50, high: 88, low: 14, close: 51, highlight: true, annotation: "Open ≈ Close" }],
    chartExampleTitle: "Educational Sample: H4 Downtrend Stall at Prior Demand",
    chartExampleNote:
      "Explicitly labeled educational OHLC scenario showing prior decline, a Doji pausing at support, and a bullish confirmation close before continuation.",
    chartExampleCandles: [
      { label: "1", open: 78, high: 80, low: 66, close: 68 },
      { label: "2", open: 68, high: 70, low: 54, close: 56 },
      { label: "3", open: 56, high: 58, low: 41, close: 43 },
      { label: "4", open: 43, high: 52, low: 34, close: 43.5, highlight: true, annotation: "Doji at Support" },
      { label: "5", open: 43.5, high: 61, low: 41, close: 59, annotation: "Bullish Close Confirmation" },
      { label: "6", open: 59, high: 71, low: 55, close: 68 },
    ],
    practiceExercise: {
      prompt:
        "Inspect this isolated 5-bar educational sequence near a daily resistance zone. What makes candle 4 analytically significant, and what is required before treating it as bearish?",
      bars: [
        { label: "1", open: 22, high: 36, low: 20, close: 35 },
        { label: "2", open: 35, high: 52, low: 33, close: 50 },
        { label: "3", open: 50, high: 69, low: 48, close: 67 },
        { label: "4", open: 67, high: 82, low: 59, close: 67.5, highlight: true },
        { label: "5", open: 67.5, high: 69, low: 49, close: 51 },
      ],
      options: [
        "Candle 4 is a Doji showing equilibrium at resistance, and Candle 5 confirms bearish control by closing below Candle 4's low.",
        "Candle 4 guarantees an immediate 100-pip drop regardless of Candle 5.",
        "Candle 4 is a Marubozu trend continuation candle.",
      ],
      correctIndex: 0,
      explanation:
        "Candle 4 has virtually identical open and close (67 vs. 67.5) with wicks on both sides after a rally, signaling exhaustion; Candle 5 closing below its low provides confirmation.",
    },
  },
  {
    id: "hammer",
    name: "Hammer",
    category: "single",
    bias: "bullish",
    signalType: "Potential Bullish Reversal",
    structure:
      "Small real body near the top of the candle range, minimal or no upper wick, and a lower wick at least 2× the body height.",
    formation:
      "Sellers drove price sharply lower after the open, but buyers stepped in aggressively before the close, absorbing supply and pushing price back near the session high.",
    marketContext:
      "Requires a preceding downward swing and preferably a sweep into historical support, round-number liquidity, or a higher-timeframe demand zone.",
    confirmation:
      "Look for the next candle to hold above the Hammer's low and close higher (ideally above the Hammer's real body) to confirm buyers are sustaining the recovery.",
    entryExitConcepts:
      "Conservative traders enter on a break/close above the Hammer high or on a partial retest of the upper half of the Hammer wick/body, targeting nearby resistance.",
    stopLossPrinciple:
      "Placed safely below the Hammer's lower wick extreme plus spread allowance, since a close below that wick indicates sellers overwhelmed the absorption.",
    failureConditions:
      "High failure rate when appearing during strong macro downtrends, on very thin volume, or when the next candle immediately gaps or closes back below the Hammer midpoint.",
    commonMistakes: [
      "Calling the same shape a Hammer when it appears at the top of an uptrend (that is a Hanging Man).",
      "Ignoring wick-to-body ratio (the lower wick must dominate the range).",
      "Placing stops too tight right at the open/close instead of beyond the lower wick.",
    ],
    anatomyCandles: [{ label: "Hammer", open: 74, high: 80, low: 18, close: 78, highlight: true, annotation: "Lower wick ≥ 2× body" }],
    chartExampleTitle: "Educational Sample: Rejection of Prior Week Low",
    chartExampleNote: "Sample price action illustrating liquidity sweep below support followed by rapid buying recovery.",
    chartExampleCandles: [
      { label: "1", open: 84, high: 86, low: 68, close: 70 },
      { label: "2", open: 70, high: 73, low: 54, close: 57 },
      { label: "3", open: 57, high: 60, low: 45, close: 47 },
      { label: "4", open: 47, high: 52, low: 21, close: 50, highlight: true, annotation: "Hammer Rejection" },
      { label: "5", open: 50, high: 66, low: 48, close: 64, annotation: "Follow-through" },
      { label: "6", open: 64, high: 76, low: 60, close: 74 },
    ],
    practiceExercise: {
      prompt: "Why does the long lower wick of a Hammer matter psychologically at a support level?",
      bars: [
        { label: "1", open: 76, high: 78, low: 60, close: 62 },
        { label: "2", open: 62, high: 64, low: 47, close: 49 },
        { label: "3", open: 49, high: 52, low: 20, close: 50, highlight: true },
      ],
      options: [
        "It shows sellers tried to break support lower, but strong buying demand absorbed the selling and closed price near the top of the bar.",
        "It proves institutional algorithms must rally price for the next 5 sessions.",
        "It indicates zero volatility occurred during the candle.",
      ],
      correctIndex: 0,
      explanation:
        "A Hammer reflects failed bearish continuation within the session: price probed down and was forcefully rejected back upward by buying pressure.",
    },
  },
  {
    id: "hanging-man",
    name: "Hanging Man",
    category: "single",
    bias: "bearish",
    signalType: "Potential Bearish Warning",
    structure:
      "Identical geometry to a Hammer (small body near top, long lower wick ≥ 2× body), but located after a sustained upward advance.",
    formation:
      "Despite buyers lifting price back up by the close, the deep intraday sell-off reveals emerging selling supply at elevated levels where earlier dips were shallow.",
    marketContext:
      "Must occur after an uptrend or at major resistance. Without prior upward movement, the pattern does not qualify as a Hanging Man.",
    confirmation:
      "Mandatory bearish confirmation: the following candle must close below the Hanging Man's real body (or low) before considering bearish bias.",
    entryExitConcepts:
      "Because the candle itself still closed near its high, aggressive shorts are risky; wait for a confirmed bearish close underneath the body before evaluating downside structure.",
    stopLossPrinciple:
      "Invalidation sits above the high of the Hanging Man (or the confirmation candle high if higher), allowing for normal spread noise.",
    failureConditions:
      "Frequently produces bull traps in strong trends when buyers treat the long lower wick as dip-buying strength and push price to fresh highs.",
    commonMistakes: [
      "Shorting immediately on the Hanging Man close without waiting for bearish follow-through.",
      "Confusing a Hanging Man in a downtrend with a Hammer.",
      "Overlooking trend strength on the higher timeframe.",
    ],
    anatomyCandles: [{ label: "Hanging Man", open: 78, high: 83, low: 20, close: 73, highlight: true, annotation: "After uptrend" }],
    chartExampleTitle: "Educational Sample: Exhaustion Wick at Resistance",
    chartExampleNote: "Sample sequence showing why Hanging Man signals require a subsequent bearish confirmation close.",
    chartExampleCandles: [
      { label: "1", open: 30, high: 48, low: 28, close: 46 },
      { label: "2", open: 46, high: 64, low: 44, close: 62 },
      { label: "3", open: 62, high: 79, low: 60, close: 77 },
      { label: "4", open: 77, high: 82, low: 48, close: 75, highlight: true, annotation: "Hanging Man" },
      { label: "5", open: 75, high: 76, low: 56, close: 58, annotation: "Bearish Confirmation" },
    ],
    practiceExercise: {
      prompt: "What separates a Hanging Man from a Hammer when their candle shapes look identical?",
      bars: [
        { label: "1", open: 32, high: 49, low: 30, close: 48 },
        { label: "2", open: 48, high: 68, low: 46, close: 66 },
        { label: "3", open: 66, high: 71, low: 38, close: 65, highlight: true },
      ],
      options: [
        "Preceding market context: Hanging Man appears after an uptrend and needs bearish confirmation, whereas Hammer forms after a downtrend.",
        "The Hanging Man can only appear on 1-minute charts.",
        "The Hanging Man has a long upper wick instead of a lower wick.",
      ],
      correctIndex: 0,
      explanation:
        "Context defines the pattern. Identical candle anatomy signals different order-flow implications depending on whether price rallied into resistance or sold off into support.",
    },
  },
  {
    id: "shooting-star",
    name: "Shooting Star",
    category: "single",
    bias: "bearish",
    signalType: "Potential Bearish Reversal",
    structure:
      "Small real body near the bottom of the bar, minimal lower wick, and an upper wick at least 2× the height of the real body.",
    formation:
      "Buyers attempted to extend the rally higher, running into aggressive supply or profit-taking that pushed price all the way back down near the open.",
    marketContext:
      "Forms after an upward swing into resistance, supply zones, or prior swing highs where buy-stops often cluster.",
    confirmation:
      "Wait for the next bar to fail to break the Shooting Star high and preferably close below its real body.",
    entryExitConcepts:
      "Analytical entries focus on confirmation close breaks or shallow retests into the lower portion of the rejection wick, targeting prior higher-low structure.",
    stopLossPrinciple:
      "Above the peak of the upper wick plus spread cushion, because acceptance above that wick proves demand overcame the sellers.",
    failureConditions:
      "Fails quickly during runaway fundamental trends or news spikes where an initial pullback is immediately bought up.",
    commonMistakes: [
      "Mislabeling an Inverted Hammer in a downtrend as a Shooting Star.",
      "Ignoring an overly large lower wick (which turns the bar into a Spinning Top or High-Wave candle).",
    ],
    anatomyCandles: [{ label: "Shooting Star", open: 26, high: 86, low: 20, close: 22, highlight: true, annotation: "Upper wick ≥ 2× body" }],
    chartExampleTitle: "Educational Sample: Failed Breakout Sweep at Swing High",
    chartExampleNote: "Educational example showing buyers trapped above resistance before closing back below the level.",
    chartExampleCandles: [
      { label: "1", open: 25, high: 43, low: 24, close: 41 },
      { label: "2", open: 41, high: 59, low: 39, close: 57 },
      { label: "3", open: 57, high: 84, low: 52, close: 54, highlight: true, annotation: "Shooting Star" },
      { label: "4", open: 54, high: 56, low: 39, close: 41, annotation: "Confirmed Rejection" },
    ],
    practiceExercise: {
      prompt: "Where is structural invalidation located when studying a Shooting Star setup?",
      bars: [
        { label: "1", open: 30, high: 48, low: 29, close: 46 },
        { label: "2", open: 46, high: 64, low: 45, close: 62 },
        { label: "3", open: 62, high: 88, low: 56, close: 58, highlight: true },
      ],
      options: [
        "Above the tip of the Shooting Star's upper wick (plus spread buffer).",
        "At the midpoint of Candle 1.",
        "Below the close of Candle 3.",
      ],
      correctIndex: 0,
      explanation:
        "If price trades cleanly back above the upper wick extreme, the bearish rejection thesis is invalidated.",
    },
  },
  {
    id: "inverted-hammer",
    name: "Inverted Hammer",
    category: "single",
    bias: "bullish",
    signalType: "Potential Bullish Reversal",
    structure:
      "Small real body at the bottom of the candle, little to no lower wick, and an elongated upper wick at least 2× the body size.",
    formation:
      "Following a decline, buyers tested higher prices intraday; although sellers pushed price back down toward the open, buyers prevented new lows and signaled initial demand.",
    marketContext:
      "Appears after a clear downward swing near structural support. Requires confirmation because sellers still closed price near the lows.",
    confirmation:
      "Strongly requires a bullish follow-through candle closing above the Inverted Hammer's real body (and ideally above the upper wick midpoint).",
    entryExitConcepts:
      "Wait for the bullish confirmation candle rather than entering on the Inverted Hammer close itself.",
    stopLossPrinciple:
      "Below the low of the Inverted Hammer (or confirmation bar low if lower) plus spread allowance.",
    failureConditions:
      "Without a bullish next candle, price often simply continues the downtrend as late buyers are forced to liquidate.",
    commonMistakes: [
      "Entering long immediately without bullish confirmation on the next bar.",
      "Confusing it with a Shooting Star (which appears after an uptrend).",
    ],
    anatomyCandles: [{ label: "Inverted Hammer", open: 24, high: 84, low: 19, close: 29, highlight: true, annotation: "After downtrend" }],
    chartExampleTitle: "Educational Sample: Early Demand Test at Support",
    chartExampleNote: "Educational representation requiring a strong next-candle bullish confirmation.",
    chartExampleCandles: [
      { label: "1", open: 82, high: 84, low: 64, close: 66 },
      { label: "2", open: 66, high: 68, low: 48, close: 50 },
      { label: "3", open: 50, high: 72, low: 45, close: 48, highlight: true, annotation: "Inverted Hammer" },
      { label: "4", open: 48, high: 69, low: 47, close: 67, annotation: "Bullish Confirmation" },
    ],
    practiceExercise: {
      prompt: "Why is confirmation especially critical for an Inverted Hammer compared to a regular Hammer?",
      bars: [
        { label: "1", open: 76, high: 78, low: 59, close: 61 },
        { label: "2", open: 61, high: 63, low: 44, close: 46 },
        { label: "3", open: 46, high: 72, low: 42, close: 47, highlight: true },
      ],
      options: [
        "Because sellers pushed price back down from the high to close near the low, so buyers must prove follow-through on the next bar.",
        "Because Inverted Hammers only form in sideways markets.",
        "Because Inverted Hammers have no wicks.",
      ],
      correctIndex: 0,
      explanation:
        "An Inverted Hammer tests higher prices but still ends near the bottom; confirmation verifies that buyers can actually hold higher closes.",
    },
  },
  {
    id: "marubozu",
    name: "Marubozu",
    category: "single",
    bias: "neutral",
    signalType: "Strong Momentum / Initiative Drive",
    structure:
      "Large real body with zero or negligible upper and lower wicks; price opens at one extreme and closes near the opposite extreme.",
    formation:
      "One side dominated the entire session from open to close without meaningful counter-pressure, reflecting high conviction order flow.",
    marketContext:
      "Bullish Marubozu signals strong buying initiative (often during breakouts or session opens); Bearish Marubozu signals strong selling momentum.",
    confirmation:
      "Evaluate where the Marubozu closes relative to structure: closing cleanly through resistance supports continuation, whereas a huge Marubozu slamming straight into higher-timeframe resistance may invite mean-reversion.",
    entryExitConcepts:
      "Chasing immediately after a giant extended Marubozu produces wide stops; traders commonly look for shallow pullbacks toward the 38%–50% body area or breakout retest.",
    stopLossPrinciple:
      "Often anchored behind the 50% midpoint of the Marubozu or beyond its origin extreme depending on structure.",
    failureConditions:
      "Exhaustion spikes after a long trend (climax bars) frequently reverse sharply once late momentum buyers run out of liquidity.",
    commonMistakes: [
      "Buying a massive bullish Marubozu right into a major higher-timeframe resistance ceiling.",
      "Ignoring the enormous stop distance required if entering at the close without a pullback.",
    ],
    anatomyCandles: [
      { label: "Bullish", open: 16, high: 86, low: 15, close: 85, highlight: true, annotation: "No wicks" },
      { label: "Bearish", open: 85, high: 86, low: 15, close: 16, highlight: true, annotation: "Full control" },
    ],
    chartExampleTitle: "Educational Sample: Clean Breakout Drive",
    chartExampleNote: "Educational sample showing a Bullish Marubozu breaking out of tight range consolidation.",
    chartExampleCandles: [
      { label: "1", open: 38, high: 44, low: 35, close: 41 },
      { label: "2", open: 41, high: 45, low: 36, close: 39 },
      { label: "3", open: 39, high: 74, low: 38, close: 73, highlight: true, annotation: "Bullish Marubozu" },
      { label: "4", open: 73, high: 76, low: 63, close: 67, annotation: "Shallow Pullback" },
      { label: "5", open: 67, high: 85, low: 66, close: 82 },
    ],
    practiceExercise: {
      prompt: "What is the main risk-management drawback of entering at the exact close of an unusually huge Marubozu?",
      bars: [
        { label: "1", open: 30, high: 34, low: 28, close: 32 },
        { label: "2", open: 32, high: 82, low: 31, close: 81, highlight: true },
      ],
      options: [
        "Your structural stop-loss behind the candle's origin is very far away, which can degrade risk-to-reward unless you wait for a pullback or structure.",
        "Marubozu candles never happen on Forex pairs.",
        "A Marubozu always means price will immediately reverse 100%.",
      ],
      correctIndex: 0,
      explanation:
        "Wide expansion bars stretch stop-loss distance and risk chasing an exhausted move; evaluating pullbacks and R:R protects capital.",
    },
  },
  {
    id: "spinning-top",
    name: "Spinning Top",
    category: "single",
    bias: "neutral",
    signalType: "Indecision / Momentum Pause",
    structure:
      "Small real body centered roughly in the middle of the bar with noticeable upper and lower wicks of similar length.",
    formation:
      "Both buyers and sellers pushed price outside the middle range, but neither held an advantage by the close.",
    marketContext:
      "Signals a pause or cooling of directional momentum. In trends it often precedes consolidation; at key turning points it suggests waning conviction.",
    confirmation:
      "Do not trade Spinning Tops standalone; wait for directional breakout beyond the Spinning Top's range with structural alignment.",
    entryExitConcepts:
      "Acts as a warning to tighten analysis or await confirmation rather than forcing premature trades.",
    stopLossPrinciple:
      "If part of a confirmed reversal sequence, invalidation rests outside the opposite extreme of the pattern zone.",
    failureConditions:
      "Very common during overlapping quiet hours; isolated Spinning Tops have almost zero predictive power.",
    commonMistakes: [
      "Treating every small-body candle in a sideways market as a reversal setup.",
      "Over-interpreting tiny color differences between a bullish vs. bearish Spinning Top body.",
    ],
    anatomyCandles: [{ label: "Spinning Top", open: 47, high: 78, low: 22, close: 52, highlight: true, annotation: "Balanced wicks" }],
    chartExampleTitle: "Educational Sample: Pause Before Continuation or Turn",
    chartExampleNote: "Educational visualization of momentum pausing after an impulse swing.",
    chartExampleCandles: [
      { label: "1", open: 26, high: 46, low: 24, close: 44 },
      { label: "2", open: 44, high: 66, low: 43, close: 64 },
      { label: "3", open: 64, high: 79, low: 52, close: 61, highlight: true, annotation: "Spinning Top Pause" },
      { label: "4", open: 61, high: 65, low: 45, close: 47 },
    ],
    practiceExercise: {
      prompt: "Does the color (green vs. red) of a Spinning Top's tiny real body strongly determine market direction on its own?",
      bars: [
        { label: "1", open: 46, high: 76, low: 24, close: 50, highlight: true },
      ],
      options: [
        "No. Both colors express indecision and require subsequent price confirmation and structural context.",
        "Yes, a green Spinning Top always guarantees an uptrend.",
        "Yes, a red Spinning Top guarantees a market crash.",
      ],
      correctIndex: 0,
      explanation:
        "Because the body is small relative to balanced upper and lower wicks, neither buyers nor sellers won the bar regardless of slight body color.",
    },
  },
  {
    id: "bullish-engulfing",
    name: "Bullish Engulfing",
    category: "double",
    bias: "bullish",
    signalType: "Bullish Reversal / Shift",
    structure:
      "A smaller bearish candle followed immediately by a larger bullish candle whose real body completely covers (engulfs) the prior candle's real body.",
    formation:
      "Sellers closed Candle 1 weak, but in Candle 2 buyers overwhelmed selling supply, driving price above Candle 1's opening level and closing strong.",
    marketContext:
      "Most reliable after a clear downward swing testing higher-timeframe support or demand.",
    confirmation:
      "Look for Candle 2 to close cleanly near its highs with meaningful range expansion compared to recent bars.",
    entryExitConcepts:
      "Approaches include waiting for a modest pullback into 30%–50% of the engulfing body or continuation above Candle 2's high, targeting prior lower-high resistance.",
    stopLossPrinciple:
      "Below the lower of the two candles' lows plus spread allowance.",
    failureConditions:
      "Fails frequently when Candle 2 runs immediately into nearby overhead resistance or forms inside messy range chop.",
    commonMistakes: [
      "Counting a candle that only engulfs part of the prior body or merely breaks a wick without closing above the prior open.",
      "Ignoring massive candle size that leaves poor risk-to-reward.",
    ],
    anatomyCandles: [
      { label: "Candle 1", open: 58, high: 62, low: 40, close: 43 },
      { label: "Candle 2", open: 41, high: 74, low: 38, close: 71, highlight: true, annotation: "Engulfs body 1" },
    ],
    chartExampleTitle: "Educational Sample: Bullish Engulfing at Support",
    chartExampleNote: "Educational example showing bearish momentum reversed by an expanding bullish close.",
    chartExampleCandles: [
      { label: "1", open: 78, high: 80, low: 62, close: 64 },
      { label: "2", open: 64, high: 66, low: 49, close: 51 },
      { label: "3", open: 51, high: 53, low: 39, close: 41 },
      { label: "4", open: 40, high: 67, low: 37, close: 64, highlight: true, annotation: "Bullish Engulfing" },
      { label: "5", open: 64, high: 76, low: 59, close: 74 },
    ],
    practiceExercise: {
      prompt: "Which requirement defines a classic Bullish Engulfing body relationship?",
      bars: [
        { label: "1", open: 58, high: 61, low: 43, close: 45 },
        { label: "2", open: 44, high: 68, low: 42, close: 65, highlight: true },
      ],
      options: [
        "Candle 2's bullish real body opens at/below Candle 1's close and closes above Candle 1's open.",
        "Candle 2 must be a Doji.",
        "Candle 2 must close lower than Candle 1.",
      ],
      correctIndex: 0,
      explanation:
        "In Forex (24-hour continuous market), Candle 2 usually opens near Candle 1's close and closes decisively above Candle 1's open, enveloping its real body.",
    },
  },
  {
    id: "bearish-engulfing",
    name: "Bearish Engulfing",
    category: "double",
    bias: "bearish",
    signalType: "Bearish Reversal / Shift",
    structure:
      "A smaller bullish candle followed by a larger bearish candle whose real body completely engulfs the prior candle's real body.",
    formation:
      "Buyers held marginal gains on Candle 1, then sellers stepped in aggressively on Candle 2, wiping out prior gains and closing below Candle 1's open.",
    marketContext:
      "Forms after an upswing into resistance, supply, or prior swing highs.",
    confirmation:
      "Strong bearish close near Candle 2's low and ideally a break of immediate micro-support.",
    entryExitConcepts:
      "Watch for pullbacks into the middle of the engulfing candle or breakdown below Candle 2 low, keeping targets aligned with higher-low structure.",
    stopLossPrinciple:
      "Above the highest wick of the two-candle pair plus spread buffer.",
    failureConditions:
      "Fails if higher-timeframe trend pressure immediately absorbs the single red candle and reclaims the engulfing high.",
    commonMistakes: [
      "Trading a small bearish engulfing during sideways Asian liquidity.",
      "Placing stops too tight below the high wick.",
    ],
    anatomyCandles: [
      { label: "Candle 1", open: 42, high: 60, low: 40, close: 57 },
      { label: "Candle 2", open: 59, high: 63, low: 28, close: 31, highlight: true, annotation: "Engulfs body 1" },
    ],
    chartExampleTitle: "Educational Sample: Bearish Engulfing at Resistance",
    chartExampleNote: "Educational example showing sellers rejecting resistance and engulfing prior bullish body.",
    chartExampleCandles: [
      { label: "1", open: 28, high: 46, low: 26, close: 44 },
      { label: "2", open: 44, high: 60, low: 42, close: 58 },
      { label: "3", open: 58, high: 70, low: 56, close: 68 },
      { label: "4", open: 69, high: 73, low: 46, close: 48, highlight: true, annotation: "Bearish Engulfing" },
      { label: "5", open: 48, high: 52, low: 35, close: 38 },
    ],
    practiceExercise: {
      prompt: "In a Bearish Engulfing setup at resistance, what invalidates the pattern?",
      bars: [
        { label: "1", open: 50, high: 65, low: 48, close: 63 },
        { label: "2", open: 64, high: 67, low: 41, close: 43, highlight: true },
      ],
      options: [
        "Price rallies and closes above the highest wick of the two-candle pattern.",
        "Price stays below resistance.",
        "Candle 3 opens below Candle 2's close.",
      ],
      correctIndex: 0,
      explanation:
        "Acceptance above the pattern high proves sellers failed to hold control at resistance.",
    },
  },
  {
    id: "piercing-pattern",
    name: "Piercing Pattern",
    category: "double",
    bias: "bullish",
    signalType: "Bullish Reversal",
    structure:
      "Bearish Candle 1 followed by a bullish Candle 2 that opens near/below Candle 1's low (or close in continuous FX) and closes at least above the 50% midpoint of Candle 1's body, without fully engulfing Candle 1's open.",
    formation:
      "Selling pressure continued early in Candle 2, but buyers defended support and reclaimed more than half of the prior candle's losses.",
    marketContext:
      "Occurs at the bottom of a decline near key support. Because Forex rarely gaps intraday outside weekend opens, look for deep >50% penetration into Candle 1.",
    confirmation:
      "Wait for Candle 3 to push above Candle 1's high or hold above the 50% midpoint to confirm sustained buying.",
    entryExitConcepts:
      "Confirmation above Candle 2/1 highs or higher-low retests near the 50% midpoint level.",
    stopLossPrinciple:
      "Below the lowest low of the two-candle sequence plus spread.",
    failureConditions:
      "If Candle 2 closes below the 50% midpoint of Candle 1, buying conviction is insufficient and sellers often resume the decline.",
    commonMistakes: [
      "Accepting weak penetration under 50% of Candle 1's real body.",
      "Expecting equity-style gaps on standard intraday FX sessions.",
    ],
    anatomyCandles: [
      { label: "Candle 1", open: 76, high: 79, low: 28, close: 30 },
      { label: "Candle 2", open: 26, high: 62, low: 22, close: 59, highlight: true, annotation: "Closes > 50% body 1" },
    ],
    chartExampleTitle: "Educational Sample: >50% Recovery at Weekly Support",
    chartExampleNote: "Educational sample showing Candle 2 reclaiming over half of Candle 1's bearish body.",
    chartExampleCandles: [
      { label: "1", open: 84, high: 86, low: 66, close: 68 },
      { label: "2", open: 68, high: 70, low: 34, close: 36 },
      { label: "3", open: 34, high: 58, low: 30, close: 56, highlight: true, annotation: "Piercing > 50%" },
      { label: "4", open: 56, high: 71, low: 53, close: 69 },
    ],
    practiceExercise: {
      prompt: "What is the classic minimum threshold Candle 2 must reach inside Candle 1's body for a valid Piercing Pattern?",
      bars: [
        { label: "1", open: 72, high: 75, low: 32, close: 34 },
        { label: "2", open: 33, high: 59, low: 28, close: 56, highlight: true },
      ],
      options: [
        "Above the 50% midpoint of Candle 1's real body.",
        "Only 10% above Candle 1's low.",
        "It must close lower than Candle 1.",
      ],
      correctIndex: 0,
      explanation:
        "Closing above the 50% midpoint demonstrates that buyers absorbed more than half of the prior session's bearish impulse.",
    },
  },
  {
    id: "dark-cloud-cover",
    name: "Dark Cloud Cover",
    category: "double",
    bias: "bearish",
    signalType: "Bearish Reversal",
    structure:
      "Strong bullish Candle 1 followed by bearish Candle 2 that probes above Candle 1's close/high and closes deeper than the 50% midpoint of Candle 1's real body.",
    formation:
      "After an upbeat Candle 1, buyers lost momentum above the highs and sellers forced price well below the prior candle's midpoint.",
    marketContext:
      "Requires an advancing swing into resistance or overextended upper channel bounds.",
    confirmation:
      "Look for Candle 3 to break below Candle 2's low or confirm lower highs below resistance.",
    entryExitConcepts:
      "Analysts monitor confirmation closes below Candle 2 low, keeping stops cleanly above the swing high.",
    stopLossPrinciple:
      "Above the highest high of the two bars plus spread allowance.",
    failureConditions:
      "Often fails if penetration stops shy of the 50% level or if macro buyers swiftly absorb the dip.",
    commonMistakes: [
      "Ignoring the >50% body penetration rule.",
      "Applying it inside sideways congestion without a prior upswing.",
    ],
    anatomyCandles: [
      { label: "Candle 1", open: 26, high: 74, low: 24, close: 71 },
      { label: "Candle 2", open: 75, high: 79, low: 40, close: 43, highlight: true, annotation: "Closes < 50% body 1" },
    ],
    chartExampleTitle: "Educational Sample: Dark Cloud Cover at Resistance",
    chartExampleNote: "Educational sample showing Candle 2 closing deep below Candle 1's midpoint.",
    chartExampleCandles: [
      { label: "1", open: 24, high: 43, low: 22, close: 41 },
      { label: "2", open: 41, high: 72, low: 39, close: 70 },
      { label: "3", open: 72, high: 76, low: 47, close: 49, highlight: true, annotation: "Dark Cloud Cover" },
      { label: "4", open: 49, high: 52, low: 33, close: 36 },
    ],
    practiceExercise: {
      prompt: "How does Dark Cloud Cover differ from Bearish Engulfing?",
      bars: [
        { label: "1", open: 28, high: 70, low: 26, close: 68 },
        { label: "2", open: 70, high: 74, low: 42, close: 44, highlight: true },
      ],
      options: [
        "Dark Cloud Cover closes past the 50% midpoint of Candle 1 without necessarily closing below Candle 1's open.",
        "Dark Cloud Cover is a bullish continuation pattern.",
        "Dark Cloud Cover requires three Doji candles.",
      ],
      correctIndex: 0,
      explanation:
        "Dark Cloud Cover penetrates more than halfway into Candle 1's body; Bearish Engulfing completely envelops Candle 1's open.",
    },
  },
  {
    id: "tweezer-top",
    name: "Tweezer Top",
    category: "double",
    bias: "bearish",
    signalType: "Double Rejection at Highs",
    structure:
      "Two consecutive candles sharing nearly identical high prices (often with upper rejection wicks) after an upward move.",
    formation:
      "Buyers tested a resistance ceiling twice in consecutive sessions and were turned back at virtually the exact same price level.",
    marketContext:
      "Strongest when occurring at an established resistance level, psychological round number, or previous daily high.",
    confirmation:
      "Look for the second candle to close weak/bearish or a subsequent break below the two-bar low.",
    entryExitConcepts:
      "Break below the confirmation bar low or retest of the rejected ceiling.",
    stopLossPrinciple:
      "Above the matching twin highs plus spread/volatility buffer.",
    failureConditions:
      "Repeatedly tapping resistance can also build liquidity for an eventual breakout ('triple tap') if pullbacks stay very shallow.",
    commonMistakes: [
      "Ignoring tight consolidation right under resistance that signals accumulation rather than rejection.",
      "Placing stops directly on the exact high tick without spread margin.",
    ],
    anatomyCandles: [
      { label: "Bar 1", open: 40, high: 80, low: 38, close: 70, highlight: true },
      { label: "Bar 2", open: 70, high: 80.5, low: 44, close: 47, highlight: true, annotation: "Matching highs" },
    ],
    chartExampleTitle: "Educational Sample: Twin High Rejection",
    chartExampleNote: "Educational sample showing repeated failure at 1.1000 ceiling.",
    chartExampleCandles: [
      { label: "1", open: 34, high: 56, low: 32, close: 54 },
      { label: "2", open: 54, high: 79, low: 52, close: 71, highlight: true },
      { label: "3", open: 71, high: 79.5, low: 50, close: 53, highlight: true, annotation: "Tweezer Top" },
      { label: "4", open: 53, high: 56, low: 38, close: 40 },
    ],
    practiceExercise: {
      prompt: "What does a Tweezer Top reveal about order flow at the matching high?",
      bars: [
        { label: "1", open: 45, high: 78, low: 43, close: 69, highlight: true },
        { label: "2", open: 69, high: 78.2, low: 49, close: 51, highlight: true },
      ],
      options: [
        "Sellers defended the exact same upper boundary across two consecutive bars, forming a short-term ceiling.",
        "Buyers successfully held closes above the high.",
        "The market has permanently closed.",
      ],
      correctIndex: 0,
      explanation:
        "Matching upper extremes with bearish follow-through indicate supply capped both attempts at that price.",
    },
  },
  {
    id: "tweezer-bottom",
    name: "Tweezer Bottom",
    category: "double",
    bias: "bullish",
    signalType: "Double Rejection at Lows",
    structure:
      "Two consecutive candles sharing nearly identical lows after a downward swing, showing buyers defending the floor twice.",
    formation:
      "Candle 1 hits a support floor and pauses; Candle 2 retests the same low and closes firmer, showing supply exhaustion.",
    marketContext:
      "Most meaningful at prior swing lows, session lows, or key demand zones.",
    confirmation:
      "Candle 2 closing bullish (especially near highs) or Candle 3 breaking above the twin-bar high.",
    entryExitConcepts:
      "Entries rely on Candle 2/3 bullish confirmation, targeting prior lower-high structure.",
    stopLossPrinciple:
      "Safely beneath the matching twin lows plus spread.",
    failureConditions:
      "Fails if bounces stay tiny and sellers press price through the shared floor on high momentum.",
    commonMistakes: [
      "Ignoring higher-timeframe bearish pressure when bounces are weak.",
      "Forgetting spread buffer below the double bottom wick.",
    ],
    anatomyCandles: [
      { label: "Bar 1", open: 62, high: 65, low: 20, close: 30, highlight: true },
      { label: "Bar 2", open: 30, high: 58, low: 19.8, close: 55, highlight: true, annotation: "Matching lows" },
    ],
    chartExampleTitle: "Educational Sample: Twin Low Support Defense",
    chartExampleNote: "Educational sample showing repeated buyer defense at identical lows.",
    chartExampleCandles: [
      { label: "1", open: 78, high: 80, low: 54, close: 56 },
      { label: "2", open: 56, high: 59, low: 24, close: 31, highlight: true },
      { label: "3", open: 31, high: 52, low: 24.2, close: 50, highlight: true, annotation: "Tweezer Bottom" },
      { label: "4", open: 50, high: 68, low: 47, close: 65 },
    ],
    practiceExercise: {
      prompt: "Which price feature must align closely in a Tweezer Bottom?",
      bars: [
        { label: "1", open: 66, high: 68, low: 24, close: 34, highlight: true },
        { label: "2", open: 34, high: 58, low: 24.3, close: 54, highlight: true },
      ],
      options: [
        "The low prices of the two consecutive candles.",
        "The exact upper wick tips only.",
        "The candle colors must both be red.",
      ],
      correctIndex: 0,
      explanation:
        "Matching lows across adjacent bars reveal repeated buying absorption at the same price floor.",
    },
  },
  {
    id: "morning-star",
    name: "Morning Star",
    category: "triple",
    bias: "bullish",
    signalType: "3-Candle Bullish Reversal",
    structure:
      "1) Large bearish candle, 2) small-bodied indecision candle (Doji or Spinning Top) at the low, 3) strong bullish candle closing well above the midpoint of Candle 1.",
    formation:
      "Represents a 3-stage transition: selling dominance (Bar 1), equilibrium/absorption (Bar 2), and buyer takeover (Bar 3).",
    marketContext:
      "Forms after an extended downward leg at a key support or demand zone.",
    confirmation:
      "Built directly into Bar 3, which should close >50% into Bar 1's body (ideally even higher).",
    entryExitConcepts:
      "Wait for Bar 3 completion before assessing longs on structure breaks or retests of Bar 2/3 zone.",
    stopLossPrinciple:
      "Below the lowest low of the 3-candle cluster (usually Bar 2's low) plus spread.",
    failureConditions:
      "Weak Bar 3 close (<50% of Bar 1) or immediate overhead resistance blocking follow-through.",
    commonMistakes: [
      "Entering on Bar 2 before Bar 3 confirms the bullish shift.",
      "Accepting a Bar 3 that barely moves upward.",
    ],
    anatomyCandles: [
      { label: "1. Bear", open: 80, high: 83, low: 34, close: 36 },
      { label: "2. Star", open: 35, high: 42, low: 24, close: 37, highlight: true, annotation: "Indecision" },
      { label: "3. Bull", open: 38, high: 74, low: 36, close: 71, highlight: true, annotation: "Reclaims > 50%" },
    ],
    chartExampleTitle: "Educational Sample: Three-Phase Bottoming Sequence",
    chartExampleNote: "Educational sample showing momentum transition from sellers to buyers over three bars.",
    chartExampleCandles: [
      { label: "1", open: 86, high: 88, low: 70, close: 72 },
      { label: "2", open: 72, high: 74, low: 38, close: 40 },
      { label: "3", open: 39, high: 45, low: 28, close: 41, highlight: true, annotation: "Star" },
      { label: "4", open: 41, high: 69, low: 39, close: 66, highlight: true, annotation: "Morning Star Complete" },
      { label: "5", open: 66, high: 79, low: 62, close: 76 },
    ],
    practiceExercise: {
      prompt: "What role does the middle candle (Candle 2) play in a Morning Star?",
      bars: [
        { label: "1", open: 78, high: 80, low: 36, close: 38 },
        { label: "2", open: 37, high: 43, low: 26, close: 39, highlight: true },
        { label: "3", open: 39, high: 70, low: 38, close: 68 },
      ],
      options: [
        "It marks a pause/equilibrium where bearish momentum stalls before Candle 3 confirms bullish control.",
        "It is optional and can be omitted.",
        "It guarantees price never returns below 38.",
      ],
      correctIndex: 0,
      explanation:
        "Candle 2 shows selling pressure drying up at the low; Candle 3 then proves buyers have seized initiative.",
    },
  },
  {
    id: "evening-star",
    name: "Evening Star",
    category: "triple",
    bias: "bearish",
    signalType: "3-Candle Bearish Reversal",
    structure:
      "1) Strong bullish candle, 2) small-bodied indecision candle near the peak, 3) strong bearish candle closing >50% down into Candle 1's body.",
    formation:
      "Illustrates buying initiative (Bar 1), stalling/distribution (Bar 2), and bearish reversal momentum (Bar 3).",
    marketContext:
      "Valid after a clear upward swing approaching resistance or supply.",
    confirmation:
      "Bar 3 closes decisively below the midpoint of Bar 1.",
    entryExitConcepts:
      "Evaluated after Bar 3 closes, targeting prior higher lows or structural demand.",
    stopLossPrinciple:
      "Above the highest high of the 3-candle cluster (usually Bar 2 high) plus spread.",
    failureConditions:
      "Fails in strong uptrends when Bar 3 stalls above Bar 1's midpoint and buyers quickly resume.",
    commonMistakes: [
      "Shorting at Bar 2 before Bar 3 confirms distribution.",
      "Ignoring higher-timeframe trend strength.",
    ],
    anatomyCandles: [
      { label: "1. Bull", open: 22, high: 70, low: 20, close: 68 },
      { label: "2. Star", open: 69, high: 82, low: 64, close: 67, highlight: true, annotation: "Peak stall" },
      { label: "3. Bear", open: 66, high: 69, low: 30, close: 34, highlight: true, annotation: "Breaks > 50%" },
    ],
    chartExampleTitle: "Educational Sample: Distribution Peak Sequence",
    chartExampleNote: "Educational sample showing Evening Star topping at major resistance.",
    chartExampleCandles: [
      { label: "1", open: 22, high: 40, low: 20, close: 38 },
      { label: "2", open: 38, high: 70, low: 36, close: 68 },
      { label: "3", open: 69, high: 81, low: 65, close: 68, highlight: true, annotation: "Star" },
      { label: "4", open: 67, high: 69, low: 38, close: 41, highlight: true, annotation: "Evening Star Complete" },
      { label: "5", open: 41, high: 44, low: 26, close: 29 },
    ],
    practiceExercise: {
      prompt: "When is an Evening Star structurally incomplete and unsafe to treat as confirmed?",
      bars: [
        { label: "1", open: 28, high: 70, low: 26, close: 68 },
        { label: "2", open: 69, high: 78, low: 65, close: 67, highlight: true },
      ],
      options: [
        "Before Candle 3 closes decisively lower deep inside Candle 1's body.",
        "Only after 10 more bars appear.",
        "Whenever Candle 1 is green.",
      ],
      correctIndex: 0,
      explanation:
        "Until Candle 3 prints bearish displacement back into Candle 1, Candle 2 could merely be a bull flag pause before continuation.",
    },
  },
  {
    id: "three-white-soldiers",
    name: "Three White Soldiers",
    category: "triple",
    bias: "bullish",
    signalType: "Bullish Momentum / Reversal",
    structure:
      "Three consecutive long-bodied bullish candles, each opening within or near the prior body and closing progressively higher near its own high.",
    formation:
      "Sustained multi-session buying pressure with minimal upper wicks, demonstrating persistent demand step-by-step.",
    marketContext:
      "Significant emerging out of a base or support area. Caution: if it occurs AFTER a long already-extended rally, it can signal overbought exhaustion.",
    confirmation:
      "Consistent closes near highs with small upper wicks; watch for shallow consolidation rather than chasing vertical peaks.",
    entryExitConcepts:
      "Avoid chasing the close of Soldier #3 if distance to resistance is tiny; prefer waiting for a structured pullback / flag.",
    stopLossPrinciple:
      "Below the first or second soldier's low depending on pullback structure.",
    failureConditions:
      "Overextended three-bar surges often pull back 38%–62% immediately as early buyers take profit.",
    commonMistakes: [
      "Buying blindly after three huge bars have already reached major resistance.",
      "Counting candles with massive upper rejection wicks as clean soldiers.",
    ],
    anatomyCandles: [
      { label: "1", open: 18, high: 43, low: 16, close: 40, highlight: true },
      { label: "2", open: 35, high: 63, low: 33, close: 60, highlight: true },
      { label: "3", open: 54, high: 84, low: 52, close: 82, highlight: true, annotation: "Progressive closes" },
    ],
    chartExampleTitle: "Educational Sample: Multi-Bar Reversal Impulse",
    chartExampleNote: "Educational sample showing steady institutional accumulation followed by a healthy pullback.",
    chartExampleCandles: [
      { label: "1", open: 60, high: 62, low: 30, close: 32 },
      { label: "2", open: 32, high: 49, low: 30, close: 47, highlight: true },
      { label: "3", open: 44, high: 64, low: 42, close: 62, highlight: true },
      { label: "4", open: 59, high: 80, low: 57, close: 78, highlight: true, annotation: "3 White Soldiers" },
      { label: "5", open: 78, high: 81, low: 65, close: 70, annotation: "Pullback" },
    ],
    practiceExercise: {
      prompt: "Why do experienced traders often avoid chasing immediately at the close of the 3rd White Soldier?",
      bars: [
        { label: "1", open: 20, high: 42, low: 18, close: 40, highlight: true },
        { label: "2", open: 36, high: 62, low: 35, close: 60, highlight: true },
        { label: "3", open: 55, high: 84, low: 53, close: 82, highlight: true },
      ],
      options: [
        "Price may be short-term overextended, increasing the odds of a pullback and widening stop-loss distance.",
        "Three White Soldiers means the trend is ending immediately every time.",
        "Bullish candles cannot be followed by pullbacks.",
      ],
      correctIndex: 0,
      explanation:
        "Three strong consecutive bars often trigger short-term profit-taking; waiting for a pullback protects R:R.",
    },
  },
  {
    id: "three-black-crows",
    name: "Three Black Crows",
    category: "triple",
    bias: "bearish",
    signalType: "Bearish Momentum / Reversal",
    structure:
      "Three consecutive long-bodied bearish candles, each opening inside the prior body and closing near its session low.",
    formation:
      "Steady, persistent selling across three periods with negligible lower rejection wicks.",
    marketContext:
      "Forms near market tops or breakdown zones; late in a prolonged sell-off it may reflect capitulation.",
    confirmation:
      "Strong downward closes with small lower wicks; look for lower-high retests rather than chasing into support.",
    entryExitConcepts:
      "Look for structured retests of broken support-turned-resistance after the 3-bar displacement.",
    stopLossPrinciple:
      "Above the first or second crow's high or the broken structure ceiling.",
    failureConditions:
      "Running straight into higher-timeframe demand often triggers sharp relief rallies.",
    commonMistakes: [
      "Selling blindly at the bottom of Crow #3 right onto major support.",
      "Ignoring long lower wicks that indicate buyers are absorbing supply.",
    ],
    anatomyCandles: [
      { label: "1", open: 84, high: 86, low: 58, close: 60, highlight: true },
      { label: "2", open: 65, high: 67, low: 38, close: 40, highlight: true },
      { label: "3", open: 45, high: 47, low: 16, close: 18, highlight: true, annotation: "Steady selling" },
    ],
    chartExampleTitle: "Educational Sample: Three-Bar Breakdown Sequence",
    chartExampleNote: "Educational example showing steady bearish control after failing at resistance.",
    chartExampleCandles: [
      { label: "1", open: 54, high: 82, low: 52, close: 80 },
      { label: "2", open: 80, high: 83, low: 60, close: 62, highlight: true },
      { label: "3", open: 64, high: 66, low: 41, close: 43, highlight: true },
      { label: "4", open: 46, high: 48, low: 22, close: 24, highlight: true, annotation: "3 Black Crows" },
    ],
    practiceExercise: {
      prompt: "What happens to the quality of Three Black Crows if every candle has a very long lower wick?",
      bars: [
        { label: "1", open: 80, high: 82, low: 38, close: 64 },
        { label: "2", open: 65, high: 68, low: 28, close: 55 },
        { label: "3", open: 56, high: 59, low: 22, close: 49 },
      ],
      options: [
        "It weakens the pattern because long lower wicks indicate buyers are aggressively rejecting lower prices.",
        "It makes the bearish pattern twice as strong.",
        "It turns the pattern into a Morning Star.",
      ],
      correctIndex: 0,
      explanation:
        "Classic Three Black Crows close near their lows, showing unopposed selling; long lower wicks reveal active buying absorption.",
    },
  },
  {
    id: "three-inside-up",
    name: "Three Inside Up",
    category: "triple",
    bias: "bullish",
    signalType: "Confirmed Bullish Inside-Bar Reversal",
    structure:
      "1) Long bearish candle, 2) smaller bullish inside candle contained inside Bar 1's body (Bullish Harami), 3) bullish candle closing above Bar 1's high/open.",
    formation:
      "Candle 2 compresses volatility (pause in selling), and Candle 3 breaks upward out of the harami compression to confirm buyers took control.",
    marketContext:
      "Forms after a downtrend near support. Built-in Bar 3 confirmation addresses the weakness of trading a standalone Harami.",
    confirmation:
      "Candle 3 closing clearly above Candle 1's open/high.",
    entryExitConcepts:
      "Evaluated after Bar 3 confirmation close or slight pullback toward Bar 2 high.",
    stopLossPrinciple:
      "Below Candle 1's low (or Candle 2's low if tighter structure fits) plus spread.",
    failureConditions:
      "Fails if Bar 3 barely pokes above Bar 1 and closes back inside with a long upper wick.",
    commonMistakes: [
      "Trading Bar 2 (the Harami) before Bar 3 actually breaks out upward.",
      "Using it in tight mid-range chop where inside bars are normal noise.",
    ],
    anatomyCandles: [
      { label: "1. Bear", open: 76, high: 79, low: 26, close: 28 },
      { label: "2. Inside", open: 38, high: 58, low: 35, close: 55, highlight: true, annotation: "Contained" },
      { label: "3. Break", open: 55, high: 86, low: 52, close: 84, highlight: true, annotation: "Closes > Bar 1" },
    ],
    chartExampleTitle: "Educational Sample: Harami Compression & Breakout",
    chartExampleNote: "Educational sample showing volatility compression on Bar 2 followed by upward resolution.",
    chartExampleCandles: [
      { label: "1", open: 84, high: 86, low: 66, close: 68 },
      { label: "2", open: 68, high: 70, low: 30, close: 32 },
      { label: "3", open: 40, high: 56, low: 37, close: 53, highlight: true, annotation: "Inside" },
      { label: "4", open: 53, high: 78, low: 50, close: 75, highlight: true, annotation: "3 Inside Up" },
    ],
    practiceExercise: {
      prompt: "Why does Three Inside Up improve upon a plain 2-candle Bullish Harami?",
      bars: [
        { label: "1", open: 74, high: 76, low: 28, close: 30 },
        { label: "2", open: 38, high: 56, low: 36, close: 54 },
        { label: "3", open: 54, high: 82, low: 52, close: 79, highlight: true },
      ],
      options: [
        "Candle 3 provides explicit breakout confirmation by closing above Candle 1's range.",
        "Candle 3 guarantees zero slippage.",
        "Candle 2 must be larger than Candle 1.",
      ],
      correctIndex: 0,
      explanation:
        "A standalone Harami only shows consolidation; Candle 3 confirms that compression resolved in favor of buyers.",
    },
  },
  {
    id: "three-inside-down",
    name: "Three Inside Down",
    category: "triple",
    bias: "bearish",
    signalType: "Confirmed Bearish Inside-Bar Reversal",
    structure:
      "1) Long bullish candle, 2) smaller bearish inside candle contained inside Bar 1's body (Bearish Harami), 3) bearish candle closing below Bar 1's low/open.",
    formation:
      "Buying momentum pauses inside Bar 2's tight range, then sellers break structure downward on Bar 3.",
    marketContext:
      "Forms after an uptrend near resistance or supply zones.",
    confirmation:
      "Bar 3 closes cleanly beneath Bar 1's open/low.",
    entryExitConcepts:
      "Confirmation close breakdown or retest of Bar 2/3 midpoint, targeting prior swing support.",
    stopLossPrinciple:
      "Above Candle 1's high plus spread buffer.",
    failureConditions:
      "If Bar 3 stalls right above Bar 1's low, buyers may defend the range low and squeeze shorts.",
    commonMistakes: [
      "Entering short on Bar 2 without waiting for Bar 3 breakdown.",
      "Ignoring higher-timeframe bullish trend support nearby.",
    ],
    anatomyCandles: [
      { label: "1. Bull", open: 26, high: 78, low: 24, close: 76 },
      { label: "2. Inside", open: 64, high: 67, low: 45, close: 48, highlight: true, annotation: "Contained" },
      { label: "3. Break", open: 48, high: 50, low: 16, close: 19, highlight: true, annotation: "Closes < Bar 1" },
    ],
    chartExampleTitle: "Educational Sample: Bearish Inside Breakdown",
    chartExampleNote: "Educational sample showing an uptrend stalling into an inside bar before breaking lower.",
    chartExampleCandles: [
      { label: "1", open: 22, high: 42, low: 20, close: 40 },
      { label: "2", open: 40, high: 76, low: 38, close: 74 },
      { label: "3", open: 63, high: 66, low: 47, close: 50, highlight: true, annotation: "Inside" },
      { label: "4", open: 50, high: 52, low: 25, close: 28, highlight: true, annotation: "3 Inside Down" },
    ],
    practiceExercise: {
      prompt: "In a valid Three Inside Down pattern, where must Candle 3 close?",
      bars: [
        { label: "1", open: 28, high: 74, low: 26, close: 72 },
        { label: "2", open: 60, high: 63, low: 44, close: 47 },
        { label: "3", open: 47, high: 49, low: 18, close: 21, highlight: true },
      ],
      options: [
        "Below Candle 1's open/low to confirm sellers broke the prior bullish bar.",
        "Above Candle 1's high.",
        "Exactly at Candle 2's open.",
      ],
      correctIndex: 0,
      explanation:
        "Closing below Candle 1 confirms downside resolution after the inside-bar pause.",
    },
  },
];
