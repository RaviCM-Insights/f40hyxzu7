import type { RoadmapLevel } from "./roadmap-levels-1-5";

export const ROADMAP_LEVELS_6_TO_10: RoadmapLevel[] = [
  {
    id: "level-6",
    number: 6,
    title: "Risk Management",
    summary: "Capital survival engineering: R:R ratios, dynamic position sizing, stop placement, drawdown asymmetry, exposure limits, and risk of ruin.",
    topics: [
      {
        id: "l6-risk-reward",
        levelId: "level-6",
        title: "Risk-to-reward ratio",
        simpleExplanation:
          "Risk-to-Reward (R:R) compares how much you lose if wrong (1R) to how much you aim to earn if right (e.g., 2R or 3R).",
        detailedExplanation:
          "If your stop-loss is 20 pips away and your target is 60 pips away, your planned R:R is 1:3 (Reward-to-Risk = 3R). Higher R:R lowers the minimum win rate required just to break even: at 1:1 you need >50% win rate before costs; at 1:2 you break even around 33.3%; at 1:3 around 25%. Never artificially stretch targets beyond opposing major resistance just to force a pretty R:R ratio!",
        practicalExample:
          "With a 25-pip stop and realistic 50-pip target before daily resistance, R:R = 1:2. Accounting for a 1.5-pip spread reduces net potential from 2.0R slightly, reinforcing cost awareness.",
        diagramType: "risk-reward-bar",
        diagramCaption: "Break-even win rate declines as average Reward-to-Risk increases.",
        terminology: [
          { term: "R-Multiple", definition: "Measuring every trade outcome as a multiple of initial risk 1R (e.g., -1R loss, +2.4R win)." },
        ],
        commonMistakes: [
          "Dragging take-profit targets unrealistically far into major barriers just to hit '1:5 R:R' on paper.",
        ],
        practiceQuestions: [
          {
            prompt: "What is the theoretical break-even win rate (before costs) for a 1:2 Risk-to-Reward strategy?",
            answerGuide: "1 ÷ (1 + 2) = 33.33%.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "If a setup has a 30-pip stop-loss and a 75-pip take-profit, what is its Reward-to-Risk multiple?",
            options: ["2.5R (1:2.5)", "0.4R", "3.0R"],
            correctIndex: 0,
            explanation: "75 ÷ 30 = 2.5R.",
          },
        ],
      },
      {
        id: "l6-position-sizing",
        levelId: "level-6",
        title: "Position sizing",
        simpleExplanation:
          "Position sizing calculates the exact lot volume so that if your stop-loss triggers, you lose only your pre-approved dollar or percentage risk.",
        detailedExplanation:
          "The golden formula is: Lot Size = Risk Capital ($) ÷ (Stop-Loss in Pips × Pip Value per Standard Lot). Notice that stop-loss distance comes FIRST (determined by chart invalidation), and lot size adjusts SECOND to keep account risk constant. Changing lot sizes arbitrarily breaks expectancy and accelerates drawdowns.",
        practicalExample:
          "Account = $5,000, Risk = 1% ($50), Stop = 25 pips on EUR/USD ($10/pip per 1.00 lot). Lots = $50 ÷ (25 × $10) = 0.20 lots.",
        diagramType: "risk-reward-bar",
        diagramCaption: "Constant % risk maintained across varying stop-loss distances via lot scaling.",
        terminology: [
          { term: "Fixed Fractional Sizing", definition: "Risking a constant percentage of current account equity on every trade." },
        ],
        commonMistakes: [
          "Using fixed 0.10 lots on both a 10-pip M15 setup and a 90-pip D1 setup.",
        ],
        practiceQuestions: [
          {
            prompt: "With $2,500 equity, 1% risk ($25), and a 50-pip stop on EUR/USD ($10/pip/std lot), what lot size keeps risk at 1%?",
            answerGuide: "$25 ÷ (50 × $10) = 0.05 lots.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which variable should determine your Forex lot size on a valid setup?",
            options: [
              "Account risk budget divided by (stop-loss distance × pip value).",
              "Whatever round lot number feels lucky.",
              "Always using maximum broker leverage.",
            ],
            correctIndex: 0,
            explanation: "Dynamic sizing from invalidation distance keeps losses uniform in percentage terms.",
          },
        ],
      },
      {
        id: "l6-stop-loss",
        levelId: "level-6",
        title: "Stop-loss calculation",
        simpleExplanation:
          "A stop-loss sits at the objective price point where your trade thesis is proven wrong—never at an arbitrary dollar pain threshold.",
        detailedExplanation:
          "Place stop-losses behind structural invalidation (below a Higher Low/support wick for longs; above a Lower High/resistance wick for shorts) plus an ATR/spread volatility cushion. If a structural stop is too wide for your risk budget, reduce lot size; if even 0.01 micro lot exceeds risk budget, SKIP the trade instead of artificially choking the stop inside market noise.",
        practicalExample:
          "For a Hammer at 1.0800 with low wick at 1.0785, place the stop below 1.0785 minus 3–5 pips volatility/spread buffer (~1.0780).",
        diagramType: "support-resistance",
        diagramCaption: "Anchoring invalidation beyond structural wick + spread cushion.",
        terminology: [
          { term: "Structural Invalidation", definition: "Price level that disproves the premise of the trade if reached." },
          { term: "ATR Buffer", definition: "Padding added using Average True Range to avoid normal noise stop-outs." },
        ],
        commonMistakes: [
          "Moving a stop-loss further away when losing instead of accepting the planned 1R loss.",
          "Trading without a hard stop-loss and relying on 'mental stops'.",
        ],
        practiceQuestions: [
          {
            prompt: "What should you do if a valid structural stop-loss requires 80 pips, making even your smallest 0.01 lot exceed your 1% risk cap?",
            answerGuide: "Skip the trade—never tighten a stop inside invalidation noise just to force an oversized trade.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What is the primary purpose of a stop-loss?",
            options: [
              "To exit automatically at the price point where your trade thesis is invalidated and cap loss at 1R.",
              "To ensure you never have a losing trade.",
              "To widen endlessly while hoping price recovers.",
            ],
            correctIndex: 0,
            explanation: "Hard stops enforce objective invalidation and protect capital from catastrophic tail events.",
          },
        ],
      },
      {
        id: "l6-drawdown",
        levelId: "level-6",
        title: "Drawdown",
        simpleExplanation:
          "Drawdown is the percentage drop from an account equity peak to a subsequent trough—and losses require disproportionately larger gains to recover.",
        detailedExplanation:
          "Drawdown recovery math is ruthlessly asymmetric: Recover Gain % = Drawdown % ÷ (1 - Drawdown %). Losing 10% requires an +11.1% gain to recover; losing 25% requires +33.3%; losing 50% requires +100%; losing 80% requires +400%! Protecting against deep drawdowns is mathematically far easier than digging out of them.",
        practicalExample:
          "An account falling from $10,000 to $5,000 (-50%) must double ($5,000 → $10,000 = +100%) just to return to break-even.",
        diagramType: "drawdown-asymmetry",
        diagramCaption: "Exponential curve of gain required to recover from percentage drawdowns.",
        terminology: [
          { term: "Maximum Drawdown (MDD)", definition: "Largest peak-to-trough percentage decline observed over a strategy's history." },
        ],
        commonMistakes: [
          "Doubling lot sizes during a drawdown ('revenge sizing')—turning a 10% dip into account ruin.",
        ],
        practiceQuestions: [
          {
            prompt: "If an account loses 40% of its peak balance, what percentage return is needed from the trough to break even?",
            answerGuide: "0.40 ÷ (1 - 0.40) = 66.67%.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "If a $4,000 account suffers a 50% drawdown down to $2,000, what percentage gain is required to return to $4,000?",
            options: ["100%", "50%", "25%"],
            correctIndex: 0,
            explanation: "Growing $2,000 back to $4,000 requires adding $2,000, which is a +100% return.",
          },
        ],
      },
      {
        id: "l6-risk-per-trade",
        levelId: "level-6",
        title: "Risk per trade",
        simpleExplanation:
          "Risk per trade is the fixed maximum fraction of equity (typically 0.25%–1.5%) exposed to loss on any single position.",
        detailedExplanation:
          "Even a profitable 50% win-rate system has a high statistical chance of hitting 7–10 consecutive losses over 200 trades! Risking 10% per trade turns a routine 7-loss streak into >50% destruction; risking 0.5%–1% keeps the exact same losing streak manageable around 3.5%–7% drawdown, preserving emotional composure and longevity.",
        practicalExample:
          "With 1% risk per trade, a 6-loss cold streak reduces equity by ~5.85%, leaving >94% of capital intact to execute the next valid setup.",
        diagramType: "monte-carlo-fan",
        diagramCaption: "Variance across 100 trades comparing 1% vs. 5% risk per trade.",
        terminology: [
          { term: "Losing Streak Variance", definition: "Normal clustering of consecutive losses inherent in probabilistic outcomes." },
        ],
        commonMistakes: [
          "Risking 5%–15% on 'high conviction' setups—only to find out single setups can always fail.",
        ],
        practiceQuestions: [
          {
            prompt: "Approximately how much equity remains after 5 consecutive 1% compounded losses?",
            answerGuide: "0.99^5 ≈ 95.1% (about -4.9% drawdown).",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why do experienced risk managers keep single-trade risk around 0.5%–1.5%?",
            options: [
              "To survive inevitable statistical losing streaks without crippling drawdown or emotional panic.",
              "Because 1% risk guarantees zero losing trades.",
              "Because brokers forbid winning above 1%.",
            ],
            correctIndex: 0,
            explanation: "Low per-trade risk insulates the equity curve against normal statistical losing runs.",
          },
        ],
      },
      {
        id: "l6-max-exposure",
        levelId: "level-6",
        title: "Maximum exposure",
        simpleExplanation:
          "Maximum exposure caps total combined risk across ALL open trades—especially correlated pairs that move together.",
        detailedExplanation:
          "Opening 1% risk long on EUR/USD, GBP/USD, AUD/USD, and short USD/CHF simultaneously is NOT four independent 1% bets—it is essentially one concentrated ~4% short-USD bet! Set hard caps on both total open portfolio risk (e.g., max 2%–3% total open risk) and daily/weekly drawdown limits.",
        practicalExample:
          "If USD rallies sharply on surprise inflation data, correlated long EUR/USD, GBP/USD, and AUD/USD trades can all hit stop-loss within seconds.",
        diagramType: "risk-reward-bar",
        diagramCaption: "Hidden correlation stacking across USD-paired positions.",
        terminology: [
          { term: "Currency Correlation", definition: "Statistical tendency of two pairs (e.g., EUR/USD and GBP/USD) to move in tandem or opposite directions." },
        ],
        commonMistakes: [
          "Stacking 4 positively correlated trades and believing each carries isolated 1% risk.",
        ],
        practiceQuestions: [
          {
            prompt: "Why does going long EUR/USD and short USD/CHF simultaneously amplify risk rather than diversify?",
            answerGuide: "Both trades bet on US Dollar weakness and European currency strength (historically strong inverse pair correlation).",
          },
        ],
        knowledgeTest: [
          {
            prompt: "If a trader risks 1.5% each on long EUR/USD, long GBP/USD, and long AUD/USD at the same time, what is the practical USD exposure?",
            options: [
              "Up to ~4.5% concentrated short-USD exposure due to correlation.",
              "0% net risk because they are different pairs.",
              "Only 1.5% maximum possible loss.",
            ],
            correctIndex: 0,
            explanation: "All three positions share short USD exposure and frequently stop out simultaneously during USD spikes.",
          },
        ],
      },
      {
        id: "l6-risk-of-ruin",
        levelId: "level-6",
        title: "Risk of ruin",
        simpleExplanation:
          "Risk of Ruin (RoR) is the statistical probability that an account drops to an unrecoverable drawdown threshold before achieving long-term expectancy.",
        detailedExplanation:
          "Risk of Ruin rises sharply as per-trade risk increases, win rate drops, or payoff asymmetry shrinks. Even a positive-expectancy system CAN suffer severe ruin if bet sizes are oversized relative to variance (analogous to overbetting beyond Kelly Criterion). Keeping risk per trade conservative keeps Risk of Ruin near zero for positive-EV strategies.",
        practicalExample:
          "Use the Risk of Ruin calculator in the Mathematical Trading tab to test how moving from 1% risk to 8% risk transforms ruin probability at identical win rate and R:R.",
        diagramType: "monte-carlo-fan",
        diagramCaption: "Diverging equity paths showing how oversized risk causes ruin despite positive EV.",
        terminology: [
          { term: "Ruin Threshold", definition: "Pre-defined drawdown level (e.g., -50% or -100%) marking functional strategy collapse." },
        ],
        commonMistakes: [
          "Assuming positive average expectancy automatically makes ruin impossible regardless of position sizing.",
        ],
        practiceQuestions: [
          {
            prompt: "Name the two fastest ways to push Risk of Ruin close to 0% for a positive-EV strategy.",
            answerGuide: "Reduce risk % per trade (e.g., ≤1%) and enforce strict stop-losses + daily loss limits.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which change MOST dramatically increases Risk of Ruin for a valid trading edge?",
            options: [
              "Increasing risk per trade from 1% to 10%.",
              "Reducing risk per trade from 1% to 0.5%.",
              "Keeping a trading journal.",
            ],
            correctIndex: 0,
            explanation: "Oversizing magnifies normal variance until losing streaks cripple capital.",
          },
        ],
      },
      {
        id: "l6-capital-protection",
        levelId: "level-6",
        title: "Trading capital protection",
        simpleExplanation:
          "Capital protection treats your balance as non-renewable educational fuel—using circuit breakers, strict stops, and cost awareness to stay in the game.",
        detailedExplanation:
          "No analysis matters if you blow your capital during your learning curve. Institutional desks apply layered guardrails: max risk per trade (≤1%), max daily loss limit (e.g., 2R–3R stop trading for the day), max weekly drawdown pause, no widening stops, and avoiding thin news spikes. Students should master consistency on demo accounts first.",
        practicalExample:
          "A personal circuit breaker rule: 'After 2 full stop-outs (-2R) in one day, close charts until tomorrow to prevent emotional revenge trading.'",
        diagramType: "drawdown-asymmetry",
        diagramCaption: "Layered safety caps: Per-Trade → Daily Circuit Breaker → Weekly Review.",
        terminology: [
          { term: "Daily Loss Circuit Breaker", definition: "Pre-committed limit where trading stops immediately for the day to prevent tilt." },
        ],
        commonMistakes: [
          "Funding real money accounts immediately before proving process discipline on demo.",
        ],
        practiceQuestions: [
          {
            prompt: "Why are daily loss limits effective even when your setups look tempting after two losses?",
            answerGuide: "They force an objective cooling-off period when judgment is most impaired by frustration.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What is the primary goal of a student's early trading phase?",
            options: [
              "Protecting capital, building repeatable process habits, and mastering risk math.",
              "Doubling a small account in one week using maximum leverage.",
              "Removing stop-losses to raise win rate.",
            ],
            correctIndex: 0,
            explanation: "Longevity and process mastery precede consistent performance.",
          },
        ],
      },
    ],
  },
  {
    id: "level-7",
    number: 7,
    title: "Trading Psychology",
    summary: "Behavioral discipline: recognizing fear/greed loops, eliminating FOMO and revenge trading, and executing a written plan.",
    topics: [
      {
        id: "l7-emotional-decisions",
        levelId: "level-7",
        title: "Emotional decision-making",
        simpleExplanation:
          "Uncertain financial outcomes trigger fight-or-flight stress responses, tempting traders to abandon pre-planned rules mid-trade.",
        detailedExplanation:
          "Behavioral finance research (such as Kahneman and Tversky's prospect theory concepts) shows humans feel losses roughly twice as intensely as equivalent gains. In markets, that produces 'loss aversion': cutting winning trades prematurely out of fear of losing unrealized profit, while letting losers run past invalidation hoping they come back.",
        practicalExample:
          "Closing a valid 2.5R setup early at +0.4R out of anxiety, while refusing to close an invalidated trade at -1R until it hits -2.5R.",
        diagramType: "none",
        terminology: [
          { term: "Disposition Effect", definition: "Tendency to realize small gains too quickly while holding losing positions too long." },
        ],
        commonMistakes: [
          "Judging trading skill by the outcome of a single random trade instead of rule adherence over 30+ trades.",
        ],
        practiceQuestions: [
          {
            prompt: "How does loss aversion distort Risk-to-Reward execution?",
            answerGuide: "Traders choke winners early (shrinking average win) and widen stops on losers (expanding average loss).",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What behavioral mistake occurs when a trader closes winners at +0.3R out of anxiety but moves stops wider on losers?",
            options: [
              "Inverting their Risk-to-Reward profile due to loss aversion.",
              "Optimal mathematical compounding.",
              "Proper expectancy discipline.",
            ],
            correctIndex: 0,
            explanation: "Small wins plus large uncapped losses destroy positive expected value.",
          },
        ],
      },
      {
        id: "l7-fear-greed",
        levelId: "level-7",
        title: "Fear and greed",
        simpleExplanation:
          "Fear causes hesitation, early exits, and missed valid setups; greed causes over-leveraging, chasing extended candles, and ignoring targets.",
        detailedExplanation:
          "Both emotions intensify when position size exceeds psychological comfort. When risking 10% of equity, every 5-pip tick triggers adrenaline. Sizing conservatively (e.g., 0.5%–1%) and automating predetermined stop/target brackets dramatically dampens emotional spikes.",
        practicalExample:
          "After three straight wins, greed whispers 'increase lots 4× on this next setup'—frequently resulting in giving back all prior gains on one normal loss.",
        diagramType: "none",
        terminology: [
          { term: "Euphoria Bias", definition: "Overconfidence after a winning streak leading to oversized risk or sloppy rule-breaking." },
        ],
        commonMistakes: [
          "Increasing risk aggressively right after a winning streak without increasing sample size evidence.",
        ],
        practiceQuestions: [
          {
            prompt: "What is the simplest structural fix when you notice heart-racing fear or greed watching a live chart?",
            answerGuide: "Reduce position size per trade until the dollar swing feels boring and routine.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which emotion typically drives chasing a giant candle that has already moved far past its entry zone?",
            options: ["Greed / FOMO (Fear Of Missing Out)", "Disciplined patience", "Risk aversion"],
            correctIndex: 0,
            explanation: "FOMO pressures traders into late entries with poor Risk-to-Reward.",
          },
        ],
      },
      {
        id: "l7-patience",
        levelId: "level-7",
        title: "Patience",
        simpleExplanation:
          "Patience means letting price come to your pre-marked structural zones and waiting for candle confirmation—accepting that flat (no trade) is an active position.",
        detailedExplanation:
          "Most market hours are noisy consolidation without clean edge. Professional traders spend most of their screen time observing, alerting, and passing on B-grade setups so capital and mental energy stay ready for A-grade confluence.",
        practicalExample:
          "Setting a price alert at 1.0820 demand and stepping away until the alert triggers, rather than staring at M1 candles for 3 hours and forcing a mid-range trade.",
        diagramType: "none",
        terminology: [
          { term: "Price Alerting", definition: "Using threshold notifications at key levels to eliminate boredom-induced impulse entries." },
        ],
        commonMistakes: [
          "Feeling you must take a trade every single day to justify sitting at the desk.",
        ],
        practiceQuestions: [
          {
            prompt: "Why is 'no trade' often the highest-expectancy decision during choppy mid-range markets?",
            answerGuide: "Staying flat avoids spread drag and random whipsaw losses while preserving capital for clear edge.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which habit directly combats boredom trading?",
            options: [
              "Setting alerts at key levels and using a pre-entry checklist before executing.",
              "Switching down to 15-second charts for constant action.",
              "Removing take-profits.",
            ],
            correctIndex: 0,
            explanation: "Alerts and checklists decouple analysis from boredom impulses.",
          },
        ],
      },
      {
        id: "l7-discipline",
        levelId: "level-7",
        title: "Discipline",
        simpleExplanation:
          "Discipline is executing your documented trading plan consistently whether your last three trades won or lost.",
        detailedExplanation:
          "Because short-term outcomes are noisy, you can follow every rule perfectly and lose (-1R), or break every rule recklessly and win (+2R). Rewarding yourself ONLY for rule compliance—tracking 'Process Score %' alongside R-outcomes in your journal—trains proper long-term habits.",
        practicalExample:
          "Recording in your journal: 'Setup matched all 5 rules; lost -1R cleanly at stop. Process Grade: A+' versus 'Chased FOMO entry; got lucky +1R. Process Grade: F.'",
        diagramType: "none",
        terminology: [
          { term: "Resulting Bias", definition: "Judging decision quality solely by short-term outcome rather than process adherence." },
        ],
        commonMistakes: [
          "Treating a lucky win on a bad impulsive trade as validation to repeat the bad habit.",
        ],
        practiceQuestions: [
          {
            prompt: "Why should a Demo Trading Journal grade process execution separately from financial profit/loss?",
            answerGuide: "Because bad habits occasionally get lucky; separating process from luck stops bad habits from reinforcing.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What is 'resulting' (outcome bias) in trading psychology?",
            options: [
              "Assuming a decision was smart solely because it happened to make money, or wrong solely because a valid setup hit stop-loss.",
              "Calculating pip values accurately.",
              "Testing a strategy on 500 historical trades.",
            ],
            correctIndex: 0,
            explanation: "In probabilistic systems, good decisions can lose once and reckless bets can win once.",
          },
        ],
      },
      {
        id: "l7-overtrading",
        levelId: "level-7",
        title: "Overtrading",
        simpleExplanation:
          "Overtrading is taking low-quality, excessive, or revenge trades driven by boredom, FOMO, or anger—eroding equity via losses and spread costs.",
        detailedExplanation:
          "Overtrading occurs in two primary forms: revenge trading after a loss to 'make it back fast', and boredom trading during sideways chop. Beyond hurting win rate, high frequency multiplies spread and commission drag rapidly.",
        practicalExample:
          "Taking 12 impulsive trades in one afternoon at 1.5-pip spread costs consumes 18 pips of cost drag even before directional error.",
        diagramType: "none",
        terminology: [
          { term: "Revenge Trading", definition: "Impulsively entering immediate low-quality trades after a loss to recover emotionally." },
        ],
        commonMistakes: [
          "Trying to 'win back' a daily -2R loss in the final hour of a Friday session.",
        ],
        practiceQuestions: [
          {
            prompt: "List two concrete guardrails that prevent overtrading.",
            answerGuide: "1) Maximum trades per day cap (e.g., 2–3), and 2) mandatory 30-minute or end-of-day cooldown after 2 consecutive losses.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which behavior defines revenge trading?",
            options: [
              "Opening unplanned or oversized trades right after a loss to recover money immediately.",
              "Stepping away after hitting a daily drawdown stop.",
              "Reviewing losing trades calmly on the weekend.",
            ],
            correctIndex: 0,
            explanation: "Revenge trades stem from emotional frustration rather than objective chart rules.",
          },
        ],
      },
      {
        id: "l7-trading-plans",
        levelId: "level-7",
        title: "Trading plans",
        simpleExplanation:
          "A trading plan is your written rulebook specifying markets, sessions, entry criteria, invalidation, position sizing, exits, and review routines.",
        detailedExplanation:
          "Decisions made calmly BEFORE market hours outperform decisions invented during live price movement. A strong plan includes: 1) Allowed pairs & sessions, 2) Structural & confirmation rules, 3) Max risk per trade & daily cap, 4) Trade management rules (no widening stops), and 5) Journaling protocol.",
        practicalExample:
          "Documenting: 'Trade only EUR/USD and GBP/USD during London/NY overlap; risk strictly 1%; require H4 structure alignment + H1 confirmation candle.'",
        diagramType: "strategy-pipeline",
        diagramCaption: "Written trading plan workflow eliminating mid-candle guesswork.",
        terminology: [
          { term: "Pre-Trade Checklist", definition: "Mandatory list of binary pass/fail conditions checked before placing any order." },
        ],
        commonMistakes: [
          "Keeping vague mental guidelines like 'buy dips when it looks good' instead of testable written criteria.",
        ],
        practiceQuestions: [
          {
            prompt: "Why must a trading plan specify what happens when you are WRONG before entering?",
            answerGuide: "Pre-defining invalidation eliminates emotional bargaining when price moves against you.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which element is essential in any responsible trading plan?",
            options: [
              "Explicit risk-per-trade caps, invalidation rules, and objective entry/exit criteria.",
              "A guaranteed monthly return target.",
              "Rules allowing infinite stop widening.",
            ],
            correctIndex: 0,
            explanation: "Plans govern risk and repeatable execution—never guaranteed profit quotas.",
          },
        ],
      },
      {
        id: "l7-consistency",
        levelId: "level-7",
        title: "Maintaining consistency",
        simpleExplanation:
          "Consistency grows from repeating the same controlled process across 50–100+ sample trades, journaling honestly, and refining rules slowly from data.",
        detailedExplanation:
          "Beginners often jump between strategies every 5 losing trades ('system hopping'), resetting their learning curve endlessly. Evaluate performance across statistically meaningful sample blocks (e.g., 30–50 documented demo setups) using consistent risk sizing and weekly post-trade reviews.",
        practicalExample:
          "Reviewing 30 journaled demo trades every Sunday reveals that 70% of your losses occurred outside London/NY hours or under FOMO tags—giving concrete evidence to refine rules.",
        diagramType: "strategy-pipeline",
        diagramCaption: "Feedback loop: Execute Plan → Journal Demo Trades → Review Data → Refine Rules.",
        terminology: [
          { term: "Sample Size Thinking", definition: "Evaluating an edge across 30–100+ uniform trades rather than 1–3 isolated outcomes." },
        ],
        commonMistakes: [
          "Abandoning a sound strategy after 4 consecutive normal losses.",
        ],
        practiceQuestions: [
          {
            prompt: "Why is 'system hopping' after 5 losing trades counterproductive?",
            answerGuide: "Five trades are statistically tiny; abandoning rules mid-variance prevents ever learning real strengths or flaws.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "How do disciplined students steadily improve consistency?",
            options: [
              "Executing uniform rules across meaningful sample sizes and auditing journal data periodically.",
              "Switching indicators every Monday morning.",
              "Hiding losing trades from their journal.",
            ],
            correctIndex: 0,
            explanation: "Objective journaling across steady sample blocks isolates genuine edge vs. behavioral leaks.",
          },
        ],
      },
    ],
  },
  {
    id: "level-8",
    number: 8,
    title: "Mathematical Trading",
    summary: "Quantitative foundations: probability, expected value, win-rate/payoff tradeoffs, profit factor, compounding, and Monte Carlo variance.",
    topics: [
      {
        id: "l8-probability",
        levelId: "level-8",
        title: "Probability",
        simpleExplanation:
          "Trading is probabilistic, not deterministic: any individual trade outcome is uncertain, while statistical patterns emerge across large series of trades.",
        detailedExplanation:
          "If a setup has a genuine 45% historical win rate, any next trade still has a 55% chance of losing—and losing 5 times in a row happens roughly (0.55)^5 = 5.0% of the time (about once every 20 attempts!). Understanding independent trial clusters eliminates shock when losing streaks occur.",
        practicalExample:
          "At a 50% win rate, the probability of 4 straight losses is (0.5)^4 = 6.25%—meaning it is mathematically routine over 100 trades.",
        diagramType: "monte-carlo-fan",
        diagramCaption: "Random sequence dispersion across identical probability parameters.",
        terminology: [
          { term: "Bernoulli Trial", definition: "Single independent event with two primary outcomes (win or loss) under fixed probabilities." },
        ],
        commonMistakes: [
          "Gambler's fallacy: thinking 'I lost 4 times in a row, so the 5th trade MUST win' and doubling risk.",
        ],
        practiceQuestions: [
          {
            prompt: "With a 40% win rate, what is the chance of losing 3 independent trades in a row?",
            answerGuide: "(0.60)^3 = 0.216, or 21.6%.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What is the 'Gambler's Fallacy' in trading?",
            options: [
              "Believing a winning trade is 'due' simply because several prior trades lost, tempting oversized bets.",
              "Using fixed 1% risk sizing.",
              "Calculating probabilities across 200 trades.",
            ],
            correctIndex: 0,
            explanation: "Assuming independent setups owe a reversion distorts risk sizing dangerously.",
          },
        ],
      },
      {
        id: "l8-statistics",
        levelId: "level-8",
        title: "Statistics",
        simpleExplanation:
          "Trading statistics measure central tendency, dispersion, and skew across trade logs so decisions rely on data instead of selective memory.",
        detailedExplanation:
          "Track median vs. mean (since one huge outlier win can skew averages), standard deviation of R-returns, maximum consecutive losses, and performance segmented by pair, session, and emotion tag. Beware small sample bias: 10 lucky trades tell you almost nothing statistically.",
        practicalExample:
          "A strategy with Mean = +0.4R over 100 trades might still exhibit Standard Deviation = 1.6R, explaining wide equity swings along the path.",
        diagramType: "expectancy-curve",
        diagramCaption: "Distribution of trade R-multiples separating consistency from outlier luck.",
        terminology: [
          { term: "Sample Size Bias", definition: "Drawing broad conclusions from too few observations (e.g., <30 trades)." },
        ],
        commonMistakes: [
          "Cherry-picking only favorite winning screenshots while forgetting small scratch and full-loss trades.",
        ],
        practiceQuestions: [
          {
            prompt: "Why check both mean (average) R and median R on a trade log?",
            answerGuide: "One lucky +12R outlier can mask dozens of weak losing setups in the simple average.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why is a 10-trade sample unreliable for proving long-term edge?",
            options: [
              "Random variance easily dominates small samples; larger blocks (30–100+) are needed for meaningful inference.",
              "10 trades are always impossible to record.",
              "Statistics only apply to stocks.",
            ],
            correctIndex: 0,
            explanation: "Small samples exhibit huge standard error and luck distortion.",
          },
        ],
      },
      {
        id: "l8-expected-value",
        levelId: "level-8",
        title: "Expected value",
        simpleExplanation:
          "Expected Value (EV) is the average amount gained or lost per trade over the long run: EV = (Win Rate × Avg Win) − (Loss Rate × Avg Loss).",
        detailedExplanation:
          "Positive EV (> 0) is the mathematical prerequisite for long-term profitability. Notice EV depends on BOTH accuracy (Win Rate) AND payoff asymmetry (Avg Win vs. Avg Loss)—minus transaction costs (spread, commission, slippage). A 35% win rate with 3R average wins yields EV = (0.35 × 3) − (0.65 × 1) = +0.40R per trade!",
        practicalExample:
          "If Win Rate = 42%, Avg Win = $180, Avg Loss = $100: EV = (0.42 × 180) − (0.58 × 100) = 75.60 − 58.00 = +$17.60 per trade before costs.",
        diagramType: "expectancy-curve",
        diagramCaption: "Positive EV surface balancing win rate against average R-payoff.",
        terminology: [
          { term: "Expectancy (EV in R)", definition: "(Win% × Avg Win R) − (Loss% × Avg Loss R), expressing expected gain per 1R risked." },
        ],
        commonMistakes: [
          "Chasing an 80% win rate system whose rare -6R losses make total EV negative.",
        ],
        practiceQuestions: [
          {
            prompt: "Compute EV for Win Rate 75%, Avg Win +$50, Avg Loss -$200.",
            answerGuide: "(0.75 × 50) − (0.25 × 200) = 37.50 − 50.00 = -$12.50 negative expectancy despite 75% win rate!",
          },
        ],
        knowledgeTest: [
          {
            prompt: "A strategy wins 40% of the time (+2.5R avg win) and loses 60% (-1R avg loss). What is its Expected Value per trade?",
            options: ["+0.40R", "-0.20R", "+1.50R"],
            correctIndex: 0,
            explanation: "(0.40 × 2.5) − (0.60 × 1.0) = 1.00 − 0.60 = +0.40R.",
          },
        ],
      },
      {
        id: "l8-win-rate",
        levelId: "level-8",
        title: "Win rate",
        simpleExplanation:
          "Win rate is the percentage of closed trades ending profitably: (Winning Trades ÷ Total Trades) × 100—meaningless without knowing payoff size.",
        detailedExplanation:
          "Win rate alone tells you NOTHING about profitability. Trend-following approaches often win only 30%–45% of trades while catching large 3R–6R swings; mean-reversion approaches might win 65%–70% with smaller 0.8R–1.2R targets. Evaluate win rate strictly alongside Average Win / Average Loss.",
        practicalExample:
          "38 winning trades out of 80 total trades (excluding scratch if defined cleanly, or including all trades in total) = 47.5% win rate.",
        diagramType: "expectancy-curve",
        diagramCaption: "Break-even contour showing valid profitable zones at low and high win rates.",
        terminology: [
          { term: "Hit Rate / Accuracy", definition: "Proportion of executed trades finishing above breakeven after transaction costs." },
        ],
        commonMistakes: [
          "Buying into marketing claims touting '90% accuracy!' without checking average loss size or hidden martingale risk.",
        ],
        practiceQuestions: [
          {
            prompt: "Can a strategy with an 85% win rate still lose money over 100 trades?",
            answerGuide: "Yes—if the 15% losing trades average 7× larger than the average winning trade.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Out of 50 trades, 22 win and 28 lose. What is the win rate?",
            options: ["44%", "56%", "22%"],
            correctIndex: 0,
            explanation: "(22 ÷ 50) × 100 = 44%.",
          },
        ],
      },
      {
        id: "l8-avg-win-loss",
        levelId: "level-8",
        title: "Average win and average loss",
        simpleExplanation:
          "Average Win = Gross Profits ÷ Winning Trades; Average Loss = Gross Losses ÷ Losing Trades. Their ratio (Payoff Ratio) measures trade asymmetry.",
        detailedExplanation:
          "Compare Average Win / Average Loss against your planned R:R. If you plan 1:2 trades (+2R) yet your journal shows Average Win = +1.1R and Average Loss = -1.3R, behavioral execution leaks (early exits or stop widening) are eroding your theoretical edge.",
        practicalExample:
          "20 wins totaling $3,600 (Avg Win = $180) and 30 losses totaling $2,700 (Avg Loss = $90) produce a Payoff Ratio of 2.0.",
        diagramType: "risk-reward-bar",
        diagramCaption: "Comparing realized Average Win vs. Average Loss to spot execution leaks.",
        terminology: [
          { term: "Payoff Ratio", definition: "Average Winning Trade ÷ Average Losing Trade." },
        ],
        commonMistakes: [
          "Ignoring slippage and widened stops that push Realized Average Loss above 1.0R.",
        ],
        practiceQuestions: [
          {
            prompt: "If planned stop risk is $100, why might Realized Average Loss show $118 in a trade log?",
            answerGuide: "Wider stops/slippage on news, moving stops wider mid-trade, or unfactored spread/commission costs.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "10 wins average $240 and 15 losses average $80. What is the Payoff Ratio?",
            options: ["3.0 (3:1)", "0.33", "2.0"],
            correctIndex: 0,
            explanation: "$240 ÷ $80 = 3.0.",
          },
        ],
      },
      {
        id: "l8-profit-factor",
        levelId: "level-8",
        title: "Profit factor",
        simpleExplanation:
          "Profit Factor equals Gross Profits divided by Gross Losses—showing how many dollars are earned for every $1 lost.",
        detailedExplanation:
          "Profit Factor < 1.0 loses money; 1.0 breaks even; 1.3–2.0 across a large real-world sample after spreads indicates healthy robustness; values like 6.0 on 12 trades usually reflect tiny sample luck or curve-fitting. Notice Profit Factor links directly to Win Rate and Payoff Ratio: PF = (Win% × Avg Win) ÷ (Loss% × Avg Loss).",
        practicalExample:
          "Gross Profits = $4,800 and Gross Losses = $3,000 → Profit Factor = 4,800 ÷ 3,000 = 1.60.",
        diagramType: "expectancy-curve",
        diagramCaption: "Profit Factor benchmarks from breakeven (1.0) to sustainable ranges.",
        terminology: [
          { term: "Gross Profit / Gross Loss", definition: "Total sum of all winning trades compared against total magnitude of all losing trades." },
        ],
        commonMistakes: [
          "Assuming a 4.5 Profit Factor on 8 backtested trades will hold live.",
        ],
        practiceQuestions: [
          {
            prompt: "What does a Profit Factor of 0.85 mean?",
            answerGuide: "The system loses money overall—earning only $0.85 for every $1.00 lost.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "If Gross Wins = $6,300 and Gross Losses = $4,200, what is the Profit Factor?",
            options: ["1.50", "0.67", "2.10"],
            correctIndex: 0,
            explanation: "$6,300 ÷ $4,200 = 1.50.",
          },
        ],
      },
      {
        id: "l8-compound-growth",
        levelId: "level-8",
        title: "Compound growth",
        simpleExplanation:
          "Compounding reinvests gains so returns grow exponentially—but volatility drag reduces geometric growth below simple arithmetic averages.",
        detailedExplanation:
          "Formula: Ending Capital = Starting Capital × (1 + r)^n. However, variable returns suffer 'volatility drag': +50% followed by -50% averages 0% arithmetically, yet leaves 1.5 × 0.5 = 0.75 (-25% net loss!). Smooth low-drawdown growth compounds far faster geometrically than erratic boom-and-bust swings.",
        practicalExample:
          "Starting with $2,000 growing at a hypothetical steady 3% monthly over 24 periods yields $2,000 × (1.03)^24 = $4,065.59 (illustration only—real returns vary and are never uniform).",
        diagramType: "drawdown-asymmetry",
        diagramCaption: "Geometric compounding vs. volatility drag from deep drawdowns.",
        terminology: [
          { term: "Volatility Drag", definition: "Gap between arithmetic average return and lower geometric compounded return caused by swings." },
        ],
        commonMistakes: [
          "Projecting unrealistic straight-line compound spreadsheets (e.g. '10% every week for 2 years = millions') that ignore variance, liquidity limits, and drawdowns.",
        ],
        practiceQuestions: [
          {
            prompt: "If an account gains +20% in Month 1 and loses -20% in Month 2, is it back at 0%?",
            answerGuide: "No—1.20 × 0.80 = 0.96, which is a -4% net loss.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why do steady smaller returns with tiny drawdowns outperform wild boom-and-bust returns with the same average?",
            options: [
              "Because geometric compounding penalizes large losses via volatility drag.",
              "Because losses actually increase compounding.",
              "Because brokers pay bonuses for flat lines.",
            ],
            correctIndex: 0,
            explanation: "Large drawdowns require disproportionate percentage gains just to recover.",
          },
        ],
      },
      {
        id: "l8-risk-of-ruin",
        levelId: "level-8",
        title: "Risk of ruin",
        simpleExplanation:
          "Quantitative Risk of Ruin estimates the exact probability of hitting a wipeout/drawdown floor given win probability, payoff ratio, and risk unit size.",
        detailedExplanation:
          "Classical gambler's-ruin approximations and Monte Carlo simulations demonstrate that Risk of Ruin rises exponentially once risk-per-trade exceeds a modest fraction of edge (half-Kelly or quarter-Kelly sizing). Most retail FX blowups occur not from zero edge alone, but from excessive risk-per-trade during normal variance.",
        practicalExample:
          "With 45% win rate at 2R payoff (+0.35R EV), risking 1% gives negligible ruin odds over 500 trades; risking 15% per trade creates extreme probability of -50% devastation on routine streaks.",
        diagramType: "monte-carlo-fan",
        diagramCaption: "Survival envelope vs. ruin breach across simulated trade paths.",
        terminology: [
          { term: "Kelly Fraction", definition: "Theoretical growth-maximizing bet size; practitioners use fractional Kelly (1/4–1/2) to cut drawdown severity." },
        ],
        commonMistakes: [
          "Betting full Kelly or higher based on optimistic backtest estimates.",
        ],
        practiceQuestions: [
          {
            prompt: "Why do quantitative traders rarely bet full Kelly size?",
            answerGuide: "Full Kelly assumes perfect parameter certainty and tolerates massive ~50%+ drawdowns; half/quarter-Kelly slashes drawdown dramatically.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which input lowers mathematical Risk of Ruin the most directly?",
            options: [
              "Lowering risk percentage per trade while maintaining positive expectancy.",
              "Increasing leverage per trade.",
              "Removing stop-losses.",
            ],
            correctIndex: 0,
            explanation: "Smaller risk fractions cushion equity through inevitable losing clusters.",
          },
        ],
      },
      {
        id: "l8-monte-carlo",
        levelId: "level-8",
        title: "Monte Carlo simulations",
        simpleExplanation:
          "Monte Carlo reshuffles your historical/expected trade outcomes thousands of times in random order to show how lucky or unlucky sequences affect drawdown.",
        detailedExplanation:
          "A single backtest equity curve shows only ONE sequence in which wins and losses happened to occur. Monte Carlo simulation randomly resamples trade results across 1,000+ alternate timelines—revealing the 95th-percentile worst-case drawdown you should realistically prepare for psychologically and financially.",
        practicalExample:
          "A backtest might show only -8% max drawdown, whereas 1,000 Monte Carlo shuffles reveal a 5% probability of hitting -17% drawdown simply from re-ordered losing streaks.",
        diagramType: "monte-carlo-fan",
        diagramCaption: "Multi-path Monte Carlo fan showing median, 5th-percentile, and 95th-percentile outcomes.",
        terminology: [
          { term: "Resampling with Replacement", definition: "Randomly drawing trades from an observed distribution to build thousands of alternate equity paths." },
        ],
        commonMistakes: [
          "Expecting live trading drawdown to never exceed the best-case historical backtest sequence.",
        ],
        practiceQuestions: [
          {
            prompt: "What crucial risk insight does a Monte Carlo simulation provide that a single backtest curve hides?",
            answerGuide: "The range of possible drawdowns caused solely by random trade sequencing.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why run Monte Carlo simulations on a trading strategy?",
            options: [
              "To estimate realistic worst-case drawdown dispersion from random losing-streak ordering.",
              "To predict tomorrow's exact EUR/USD price.",
              "To artificially inflate win rate.",
            ],
            correctIndex: 0,
            explanation: "Monte Carlo stress-tests sequence risk rather than predicting prices.",
          },
        ],
      },
      {
        id: "l8-backtesting-math",
        levelId: "level-8",
        title: "Backtesting mathematics",
        simpleExplanation:
          "Backtesting math adjusts raw historical results for spreads, commissions, slippage, out-of-sample validation, and overfitting risk.",
        detailedExplanation:
          "Raw backtests almost always look rosier than live execution. Always deduct realistic spreads/commissions/slippage, avoid look-ahead bias (peeking at future candle highs/closes), split data into In-Sample (rule building) and Out-of-Sample (blind testing), and measure Sharpe/Calmar/Expectancy rather than total profit alone.",
        practicalExample:
          "If your rules were tuned on 2022–2023 EUR/USD data, verify them unchanged on untouched 2024 data and include a 1.5-pip cost penalty per trade.",
        diagramType: "strategy-pipeline",
        diagramCaption: "In-sample design → Out-of-sample validation → Cost-adjusted metrics.",
        terminology: [
          { term: "Curve-Fitting / Overfitting", definition: "Over-tuning parameters to match past noise so closely that live performance collapses." },
          { term: "Look-Ahead Bias", definition: "Accidentally using future bar information that wouldn't be known at trade entry time." },
        ],
        commonMistakes: [
          "Tweaking 8 indicator parameters until a past chart looks flawless, then assuming it predicts the future.",
        ],
        practiceQuestions: [
          {
            prompt: "Why must Out-of-Sample testing be strictly separated from parameter tuning?",
            answerGuide: "Testing on unseen data checks whether rules generalize rather than merely memorizing past noise.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What happens when a strategy is heavily curve-fitted to historical data?",
            options: [
              "Backtest results look exceptional, but forward/live performance typically degrades sharply.",
              "Future profits become guaranteed.",
              "Spread costs drop to zero.",
            ],
            correctIndex: 0,
            explanation: "Overfit rules memorize random past noise that does not repeat.",
          },
        ],
      },
    ],
  },
  {
    id: "level-9",
    number: 9,
    title: "Strategy Development",
    summary: "Designing testable rulebooks: objective entry/exit definitions, backtesting, forward testing, metrics auditing, and regime limitations.",
    topics: [
      {
        id: "l9-strategy-building",
        levelId: "level-9",
        title: "Strategy building",
        simpleExplanation:
          "Strategy building converts a market hypothesis (like 'pullbacks in London trend') into clear, testable, repeatable rules.",
        detailedExplanation:
          "Every coherent strategy rests on a market mechanism—why should buyers or sellers have slight imbalance here? Define: 1) Market Universe & Sessions, 2) Regime Filter (trend vs. range), 3) Setup Location, 4) Entry Trigger, 5) Stop-Loss & Target Exit, and 6) Position Sizing. Fewer robust rules outperform fragile 10-indicator checklists.",
        practicalExample:
          "Hypothesis: During London–NY overlap on EUR/USD, H4 uptrends often continue after H1 pullbacks into broken structure confirm with a bullish close.",
        diagramType: "strategy-pipeline",
        diagramCaption: "Modular blueprint from Market Hypothesis to Rule Specification.",
        terminology: [
          { term: "Market Hypothesis", definition: "Clear explanation of the supply/demand behavior a strategy aims to capture." },
        ],
        commonMistakes: [
          "Combining random conflicting indicators without any structural logic.",
        ],
        practiceQuestions: [
          {
            prompt: "Why do simpler strategies with 3–4 structural rules usually outlast complex 12-rule systems?",
            answerGuide: "Fewer degrees of freedom reduce overfitting across shifting market volatility regimes.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What should be defined FIRST when building a trading strategy?",
            options: [
              "A clear market behavior hypothesis and target regime (e.g., trend pullback vs. range breakout).",
              "A luxury lifestyle profit goal.",
              "Maximum leverage.",
            ],
            correctIndex: 0,
            explanation: "Sound strategies begin from understandable market structure/flow hypotheses.",
          },
        ],
      },
      {
        id: "l9-entry-conditions",
        levelId: "level-9",
        title: "Entry conditions",
        simpleExplanation:
          "Entry conditions are strict binary rules specifying exactly when a trade is permitted—leaving zero room for vague impulse.",
        detailedExplanation:
          "Good entry rules answer pass/fail without ambiguity: 'Is H4 structure making HH/HL? Yes/No. Did price touch the marked zone? Yes/No. Did H1 close bullishly above the prior candle high? Yes/No.' Also specify disqualifiers—like 'No entries within 30 minutes before high-impact CPI/FOMC news.'",
        practicalExample:
          "Disqualifying a textbook engulfing if distance to next opposing resistance offers less than 1.5R net after spread.",
        diagramType: "strategy-pipeline",
        diagramCaption: "Binary entry gate filtering low-R:R and news-risk setups.",
        terminology: [
          { term: "No-Trade Filter", definition: "Explicit condition disqualifying setups (e.g., low R:R room, wide spreads, major news)." },
        ],
        commonMistakes: [
          "Writing subjective entries like 'enter when momentum feels strong'.",
        ],
        practiceQuestions: [
          {
            prompt: "Why include explicit 'No-Trade Filters' alongside entry triggers?",
            answerGuide: "Avoiding poor R:R traps and illiquid spikes boosts overall expectancy more than adding extra entry triggers.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which entry condition is objectively testable?",
            options: [
              "'Enter only if D1 is above the prior swing low AND H1 closes above the prior bearish candle high at support.'",
              "'Enter whenever the chart looks bullish.'",
              "'Enter when feeling confident.'",
            ],
            correctIndex: 0,
            explanation: "Testable rules eliminate hindsight ambiguity during backtesting and live execution.",
          },
        ],
      },
      {
        id: "l9-exit-conditions",
        levelId: "level-9",
        title: "Exit conditions",
        simpleExplanation:
          "Exit conditions define BOTH losing exits (stop-loss) and winning exits (fixed targets, structural targets, or trailing stops) before entry.",
        detailedExplanation:
          "Entries get the attention, but exits actually determine P&L and Expectancy! Compare fixed-R targets (simple, reliable stats), structural targets (next opposing swing high/low), and trailing exits (catching big trends at the expense of lower win rate). Never improvise exits nervously while candles flicker.",
        practicalExample:
          "Partial scale-out at 1.5R + trailing remaining half behind new Higher Lows, OR clean all-out at opposing H4 resistance (whichever rules match your tested stats).",
        diagramType: "risk-reward-bar",
        diagramCaption: "Structured exit architecture: Stop Invalidation vs. Target / Trail.",
        terminology: [
          { term: "Trailing Stop", definition: "Stop-loss shifted progressively behind newly formed structural swings as price moves favorably." },
        ],
        commonMistakes: [
          "Moving stop-losses to breakeven way too early—turning potential +3R winners into endless 0R scratches.",
        ],
        practiceQuestions: [
          {
            prompt: "Why can moving a stop to breakeven after just +0.3R hurt long-term strategy performance?",
            answerGuide: "Normal pullback noise taps breakeven repeatedly before trends launch, cutting off your biggest R winners.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why must exit rules be decided before opening a position?",
            options: [
              "To prevent emotional panic exits or greedy refusal to take profits during live price swings.",
              "Because exit rules cannot be written down.",
              "Because targets guarantee price reaches them.",
            ],
            correctIndex: 0,
            explanation: "Pre-planned exits enforce objective execution aligned with tested expectancy.",
          },
        ],
      },
      {
        id: "l9-trading-rules",
        levelId: "level-9",
        title: "Trading rules",
        simpleExplanation:
          "Complete trading rules unite entry triggers, exit boundaries, risk caps, news filters, and session limits into one consistent operating manual.",
        detailedExplanation:
          "Rules protect you most during stress. Include operational rules too: max daily trades, max open risk %, spread ceiling check before entry, and mandatory end-of-week audit. If a trade wasn't permitted by the written rules, it is logged as a rule violation even if it turned a profit.",
        practicalExample:
          "Rule #6: 'If spread exceeds 2.0 pips on EUR/USD, skip entry until liquidity normalizes.'",
        diagramType: "strategy-pipeline",
        diagramCaption: "Operational rules governing risk, spreads, and discipline.",
        terminology: [
          { term: "Rule Compliance Rate", definition: "Percentage of trades executed strictly within written plan criteria." },
        ],
        commonMistakes: [
          "Making endless 'exceptions' to rules whenever bored.",
        ],
        practiceQuestions: [
          {
            prompt: "Why should a spread ceiling rule belong inside every intraday trading rulebook?",
            answerGuide: "Wide spreads distort R:R and stop-loss hits during rollover or news spikes.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "If a trader breaks their written rulebook and happens to profit on one lucky trade, how should it be graded?",
            options: [
              "As a rule violation requiring behavioral correction.",
              "As proof the rulebook should be deleted.",
              "As reliable strategy validation.",
            ],
            correctIndex: 0,
            explanation: "Unguided rule-breaking produces eventual catastrophic risk even if lucky once.",
          },
        ],
      },
      {
        id: "l9-backtesting",
        levelId: "level-9",
        title: "Backtesting",
        simpleExplanation:
          "Backtesting walks candle-by-candle through historical charts without seeing the future to test how your written rules performed across past conditions.",
        detailedExplanation:
          "Use bar-replay step-by-step rather than scrolling across completed charts with hindsight! Record every triggered setup honestly—especially ugly losses—and include spread/commission deductions. Aim for at least 50–100+ trades spanning both trending and ranging months before drawing conclusions.",
        practicalExample:
          "Stepping bar-by-bar through 12 months of H1 EUR/USD data, logging 85 simulated setups with stop, target, spread cost, and final R-multiple.",
        diagramType: "strategy-pipeline",
        diagramCaption: "Blind bar-by-bar historical replay logging honest simulated R outcomes.",
        terminology: [
          { term: "Hindsight Bias", definition: "Illusion that historical turning points were obvious once future candles are visible." },
        ],
        commonMistakes: [
          "Scrolling visually over past charts with future candles visible and selectively noting only pretty setups.",
        ],
        practiceQuestions: [
          {
            prompt: "Why is blind bar-by-bar replay vastly superior to scanning completed historical charts?",
            answerGuide: "Scrolling completed charts triggers hindsight bias—making it falsely easy to avoid obvious-looking traps.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which mistake invalidates most beginner manual backtests?",
            options: [
              "Skipping messy losing setups via hindsight bias and ignoring spread/commission costs.",
              "Logging 100+ consecutive bar-replay trades.",
              "Deducting realistic spread and slippage.",
            ],
            correctIndex: 0,
            explanation: "Honest recording of losses and execution costs is vital for valid historical testing.",
          },
        ],
      },
      {
        id: "l9-forward-testing",
        levelId: "level-9",
        title: "Forward testing",
        simpleExplanation:
          "Forward testing executes your exact strategy in real time on a demo (paper) account to verify live psychology, session timing, and spread realities.",
        detailedExplanation:
          "Even honest backtests skip real-time waiting, spread spikes, rollover, and personal boredom. Run at least 30–50 forward-tested demo trades (or several weeks/months matching timeframe) and compare forward metrics (win rate, avg R, execution errors) against backtest baselines.",
        practicalExample:
          "Forward testing on demo for 6 weeks reveals you missed 30% of valid London setups due to work schedule—prompting a realistic shift to Daily/H4 swing timeframes.",
        diagramType: "strategy-pipeline",
        diagramCaption: "Backtest Baseline → Real-Time Demo Forward Test → Comparison Audit.",
        terminology: [
          { term: "Paper / Demo Forward Testing", definition: "Live real-time execution without real capital risk to validate execution and schedule fit." },
        ],
        commonMistakes: [
          "Jumping straight from a 20-trade backtest into real-money trading without forward testing.",
        ],
        practiceQuestions: [
          {
            prompt: "What real-world constraints does forward testing reveal that historical backtesting misses?",
            answerGuide: "Live emotional patience, personal schedule conflicts, live spread fluctuations, and order-entry mistakes.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Why forward test on a demo account even after a promising backtest?",
            options: [
              "To test real-time execution discipline, spread behavior, and personal schedule fit risk-free.",
              "Because demo accounts guarantee future profits.",
              "To avoid keeping a trading journal.",
            ],
            correctIndex: 0,
            explanation: "Forward testing bridges historical theory and live operational reality safely.",
          },
        ],
      },
      {
        id: "l9-performance-evaluation",
        levelId: "level-9",
        title: "Performance evaluation",
        simpleExplanation:
          "Performance evaluation audits quantitative metrics (EV, Profit Factor, Max Drawdown) alongside behavioral grades (rule adherence) to diagnose improvements.",
        detailedExplanation:
          "Compare Strategy Potential (if rules had been followed 100%) vs. Actual Realized Results. Often a student's strategy already has positive expectancy, while impulsive trades or premature exits create the net loss! Break results down by pair, session, setup type, and emotional tag.",
        practicalExample:
          "Discovering your Trend Pullback setups earned +14R while Counter-Trend Fades lost -11R immediately clarifies what to cut.",
        diagramType: "expectancy-curve",
        diagramCaption: "Segmenting R-returns by setup type, session, and process discipline.",
        terminology: [
          { term: "Attribution Analysis", definition: "Identifying which setups, sessions, or behaviors generate gains vs. losses." },
        ],
        commonMistakes: [
          "Looking only at ending account balance instead of analyzing setup-level attribution.",
        ],
        practiceQuestions: [
          {
            prompt: "If 'Rule-Compliant Trades' returned +9R over 30 trades while 'Impulse Trades' lost -12R, what is the clear priority?",
            answerGuide: "Eliminate the impulse trades first rather than changing the core strategy.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What makes performance evaluation actionable for improvement?",
            options: [
              "Segmenting outcomes by setup type, session, R-multiple, and rule compliance.",
              "Looking only at total dollar balance once a year.",
              "Deleting losing records.",
            ],
            correctIndex: 0,
            explanation: "Granular segmentation highlights exactly which habits or market regimes help or hurt.",
          },
        ],
      },
      {
        id: "l9-strategy-limitations",
        levelId: "level-9",
        title: "Strategy limitations",
        simpleExplanation:
          "Every trading strategy works best in specific market conditions and underperforms in opposing regimes—no universal strategy wins in all markets.",
        detailedExplanation:
          "Trend-following strategies thrive during sustained macro directional trends and suffer strings of small stop-outs during tight sideways chop. Range mean-reversion strategies win steadily inside bounded ranges and get crushed when a major breakout starts trending. Knowing when your strategy does NOT apply is master-level edge.",
        practicalExample:
          "A breakout pullback system stops trading or cuts risk in half during summer holiday range compression or pre-central-bank rate-decision paralysis.",
        diagramType: "market-structure",
        diagramCaption: "Regime mismatch: Trend systems stall in tight ranges; Range systems break in trends.",
        terminology: [
          { term: "Regime Dependency", definition: "Sensitivity of a strategy's performance to trending, ranging, or volatile market states." },
        ],
        commonMistakes: [
          "Searching endlessly for a mythical 'holy grail' strategy that works identically in every volatility regime.",
        ],
        practiceQuestions: [
          {
            prompt: "When does a classic trend-following pullback strategy suffer its worst losing streaks?",
            answerGuide: "During extended, choppy sideways consolidations with frequent false breakouts.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which statement accurately reflects strategy limitations?",
            options: [
              "Every strategy is regime-dependent and experiences drawdown when market conditions oppose its design.",
              "A properly tuned indicator never suffers losing months.",
              "Trend-following works best in tight 20-pip sideways chop.",
            ],
            correctIndex: 0,
            explanation: "Recognizing regime boundaries stops traders from misapplying valid tools.",
          },
        ],
      },
    ],
  },
  {
    id: "level-10",
    number: 10,
    title: "Independent Trading Analysis",
    summary: "Capstone synthesis: reading raw charts autonomously, diagnosing regime, crafting objective theses, sizing risk, and auditing history.",
    topics: [
      {
        id: "l10-analyse-charts",
        levelId: "level-10",
        title: "Analyse charts independently",
        simpleExplanation:
          "Independent chart analysis means reading price structure, levels, and momentum yourself from clean charts without relying on social media opinions or signal alerts.",
        detailedExplanation:
          "Follow a repeatable top-down routine: 1) Clear chart clutter; 2) Mark Weekly/Daily swing highs, lows, and major S&R/liquidity pools; 3) Trace current trend or range structure on H4; 4) Note upcoming economic calendar events; 5) Wait for price to test a meaningful zone before planning anything on H1/M15.",
        practicalExample:
          "Writing your own structured pre-session note on EUR/USD before checking any external commentary—preventing subconscious bias.",
        diagramType: "mtf-alignment",
        diagramCaption: "Clean independent workflow: Higher-Timeframe Map → Key Levels → Execution Plan.",
        terminology: [
          { term: "Confirmation Bias", definition: "Searching social feeds for opinions that merely agree with what you already want to happen." },
        ],
        commonMistakes: [
          "Looking at Twitter/Telegram calls before doing your own blank-chart markup.",
        ],
        practiceQuestions: [
          {
            prompt: "Why should you always perform your own blank-chart analysis BEFORE reading external market commentary?",
            answerGuide: "To train genuine analytical pattern recognition and avoid anchoring to someone else's bias.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What is the hallmark of an independent trading analyst?",
            options: [
              "Building a complete structural, level, risk, and invalidation thesis autonomously from raw price data.",
              "Following anonymous buy/sell signals blindly.",
              "Adding 15 overlapping indicators until one flashes green.",
            ],
            correctIndex: 0,
            explanation: "True independence relies on self-contained structural and mathematical reasoning.",
          },
        ],
      },
      {
        id: "l10-market-conditions",
        levelId: "level-10",
        title: "Identify market conditions",
        simpleExplanation:
          "Before picking any setup, diagnose whether the pair is currently in a Clear Trend, Balanced Range, or Chaotic / Event-Driven Chop.",
        detailedExplanation:
          "Ask three questions: 1) Are swings printing clean HH/HL or LH/LL? (Trending), 2) Is price oscillating between horizontal boundaries? (Ranging), 3) Are wicks oversized and directions reversing wildly on headlines? (Choppy / Sit Out). Matching setup logic to regime prevents most unforced errors.",
        practicalExample:
          "Recognizing GBP/USD is locked in a narrow pre-FOMC range and deciding to stay flat rather than forcing trend breakout trades.",
        diagramType: "market-structure",
        diagramCaption: "Three-way regime diagnosis: Trend vs. Range vs. Sit-Out Chop.",
        terminology: [
          { term: "Volatility Regime", definition: "Current state of directional expansion vs. range contraction or erratic event noise." },
        ],
        commonMistakes: [
          "Applying breakout continuation rules inside tight, overlapping holiday chop.",
        ],
        practiceQuestions: [
          {
            prompt: "If a chart shows long wicks on both sides of overlapping candles with zero HH/HL progression, what regime are you observing?",
            answerGuide: "Chaotic chop / noisy range—typically best avoided or traded cautiously at extreme edges only.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "What should a trend-following student do when diagnosing a tight, overlapping pre-news chop regime?",
            options: [
              "Stand aside patiently until structure resolves cleanly.",
              "Double risk to force profits out of noise.",
              "Switch to 1-second charts.",
            ],
            correctIndex: 0,
            explanation: "Standing aside during unfavorable regimes preserves capital and mental clarity.",
          },
        ],
      },
      {
        id: "l10-trading-thesis",
        levelId: "level-10",
        title: "Build a trading thesis",
        simpleExplanation:
          "A trading thesis is a complete 'IF → THEN → BECAUSE → INVALIDATION' hypothesis explaining why a scenario makes sense and exactly what disproves it.",
        detailedExplanation:
          "Frame ideas neutrally around both sides: 'IF price pulls back into 1.0840 H4 demand AND prints an H1 bullish rejection close, THEN long bias targets 1.0920 prior high (2.4R), BECAUSE higher-timeframe HH/HL remains intact; INVALIDATED on an H1 close below 1.0815.' Having an invalidation clause keeps ego out.",
        practicalExample:
          "Use the Practical Learning Lab and Demo Journal to practice writing crisp IF/THEN/INVALIDATION theses before every hypothetical trade.",
        diagramType: "strategy-pipeline",
        diagramCaption: "Structured Thesis Template: Context + Trigger + Target + Invalidation.",
        terminology: [
          { term: "Trading Thesis", definition: "Testable market scenario linking structural context, trigger condition, target, and explicit invalidation." },
        ],
        commonMistakes: [
          "Forming one-sided predictions ('EUR/USD MUST go up today') with zero invalidation plan.",
        ],
        practiceQuestions: [
          {
            prompt: "Write a 1-sentence 'IF / THEN / INVALIDATED IF' thesis for a bearish break-and-retest scenario.",
            answerGuide: "IF price retests broken 1.2650 support as resistance and prints a Shooting Star, THEN short toward 1.2550; INVALIDATED IF H1 closes back above 1.2675.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which component makes a trading thesis scientifically sound rather than a blind prediction?",
            options: [
              "An explicit objective invalidation condition explaining what proves the idea wrong.",
              "Emotional conviction that the pair 'has to' move.",
              "Using a 100% win-rate assumption.",
            ],
            correctIndex: 0,
            explanation: "Falsifiability (knowing exactly when you are wrong) separates analytical theses from guessing.",
          },
        ],
      },
      {
        id: "l10-evaluate-risk",
        levelId: "level-10",
        title: "Evaluate risk",
        simpleExplanation:
          "Before any hypothetical entry, verify stop distance, spread/cost ratio, net R:R after barriers, correlation exposure, and upcoming event risk.",
        detailedExplanation:
          "Run a 5-point pre-risk gate: 1) Stop sits behind clean structural invalidation; 2) Spread is <15% of stop width; 3) Net R:R to the nearest opposing barrier is ≥ 1.5R–2R; 4) Total portfolio correlated exposure stays within cap; 5) Lot size calculates to ≤ 1% risk.",
        practicalExample:
          "A setup looks clean technically, but high-impact Non-Farm Payrolls releases in 20 minutes—risk evaluation flags unacceptable gap/slippage hazard, so you pass.",
        diagramType: "risk-reward-bar",
        diagramCaption: "5-point pre-trade risk checklist protecting expected value.",
        terminology: [
          { term: "Event / Gap Risk", definition: "Risk of extreme slippage and spread spikes around scheduled economic releases." },
        ],
        commonMistakes: [
          "Ignoring major red-folder economic releases minutes away from an entry trigger.",
        ],
        practiceQuestions: [
          {
            prompt: "Why can an appealing M15 technical setup fail 10 minutes before a Central Bank rate decision?",
            answerGuide: "Spreads widen drastically and violent two-way liquidity spikes sweep stops on both sides unpredictably.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "If the nearest opposing resistance is 22 pips away and your structural stop requires 20 pips (with a 2-pip spread), how does risk evaluation classify this trade?",
            options: [
              "Unfavorable net Reward-to-Risk (~1:1 before slippage) — likely pass or wait for better location.",
              "Guaranteed 1:5 winner.",
              "Zero risk because resistance will surely break.",
            ],
            correctIndex: 0,
            explanation: "Sub-1.5R setups into nearby barriers offer weak compensation for variance and costs.",
          },
        ],
      },
      {
        id: "l10-document-decisions",
        levelId: "level-10",
        title: "Document decisions",
        simpleExplanation:
          "Documenting every demo trade—including reasoning, emotions, invalidation, and post-trade screenshots/notes—turns experience into structured skill.",
        detailedExplanation:
          "Memory rewrites history selectively; a disciplined journal preserves truth. Log entry reason, exit reason, planned vs. realized R, emotional state (Calm, FOMO, Fearful, Impatient, Disciplined), and one actionable takeaway. Never skip recording bad or impulsive trades—they hold your highest-value lessons.",
        practicalExample:
          "Open the Demo Trading Journal section in this Academy to log every hypothetical exercise with full psychological and mathematical fields.",
        diagramType: "strategy-pipeline",
        diagramCaption: "Structured Demo Journaling loop capturing both R-math and mindset.",
        terminology: [
          { term: "Execution Audit", definition: "Comparing what your plan instructed against what you actually executed." },
        ],
        commonMistakes: [
          "Logging only winning trades and omitting embarrassing FOMO losses.",
        ],
        practiceQuestions: [
          {
            prompt: "Why is recording your emotional state ('FOMO', 'Calm', 'Impatient') just as important as logging entry/exit price?",
            answerGuide: "It exposes correlations between emotional triggers and negative R outcomes.",
          },
        ],
        knowledgeTest: [
          {
            prompt: "Which journal practice yields the fastest educational improvement?",
            options: [
              "Honest logging of all demo trades—especially mistakes and emotional triggers—with written lessons.",
              "Deleting losing entries to keep analytics pretty.",
              "Recording prices without noting why you entered or exited.",
            ],
            correctIndex: 0,
            explanation: "Honest self-audit turns mistakes into concrete rule refinements.",
          },
        ],
      },
      {
        id: "l10-review-history",
        levelId: "level-10",
        title: "Review historical performance",
        simpleExplanation:
          "Periodic performance reviews aggregate journal metrics, quiz scores, and lab accuracy to spot recurring weaknesses and schedule targeted revision.",
        detailedExplanation:
          "At regular weekly and monthly checkpoints, audit your real metrics: Realized Win Rate, Avg Win vs. Avg Loss, Profit Factor, Expectancy in R, and emotion-tag breakdown. Compare results against Progress & Analytics in your Academy dashboard so every weakness directs your next study session.",
        practicalExample:
          "Notice in Progress & Analytics that 'FOMO' tagged trades average -0.8R while 'Disciplined' trades average +0.6R—proving your top growth lever is patience, not searching for another indicator.",
        diagramType: "expectancy-curve",
        diagramCaption: "Periodic audit linking historical demo analytics back to focused study.",
        terminology: [
          { term: "Post-Trade Review", definition: "Scheduled retrospective analyzing batches of closed trades to refine rules and behavior." },
        ],
        commonMistakes: [
          "Collecting hundreds of journal rows without ever reviewing them for patterns.",
        ],
        practiceQuestions: [
          {
            prompt: "What three numbers should anchor every monthly performance review?",
            answerGuide: "Expectancy (EV in R), Profit Factor, and Rule Compliance Rate (or Emotion-tag split).",
          },
        ],
        knowledgeTest: [
          {
            prompt: "How does a structured performance review help a developing student?",
            options: [
              "It identifies recurring setup leaks, weak knowledge areas, and emotional triggers backed by recorded data.",
              "It retroactively alters past market prices.",
              "It replaces the need for stop-losses.",
            ],
            correctIndex: 0,
            explanation: "Data-driven reviews focus study effort on actual bottlenecks.",
          },
        ],
      },
    ],
  },
];
