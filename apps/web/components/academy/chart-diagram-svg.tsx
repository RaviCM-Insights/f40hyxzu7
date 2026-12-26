"use client";

import type { DiagramKind } from "@/lib/academy/roadmap-data";
import { CandlestickSvg } from "./candlestick-svg";

export function ChartDiagramSvg({
  type,
  caption,
}: {
  type: DiagramKind;
  caption?: string;
}) {
  if (type === "none") return null;

  if (type === "ohlc-anatomy") {
    return (
      <CandlestickSvg
        title={caption || "Bullish vs. Bearish OHLC Anatomy"}
        sampleBadge="Diagram"
        bars={[
          { label: "Bullish", open: 34, high: 88, low: 18, close: 74, highlight: true, annotation: "Close > Open" },
          { label: "Bearish", open: 74, high: 88, low: 18, close: 34, highlight: true, annotation: "Close < Open" },
          { label: "Doji", open: 53, high: 82, low: 22, close: 53.5, annotation: "Balance" },
        ]}
      />
    );
  }

  if (type === "candlestick-formations") {
    return (
      <CandlestickSvg
        title={caption || "Multi-Candle Blending & Confirmation"}
        sampleBadge="Diagram"
        bars={[
          { label: "Bar 1", open: 78, high: 80, low: 34, close: 36 },
          { label: "Bar 2", open: 35, high: 83, low: 32, close: 80, highlight: true, annotation: "Engulf" },
          { label: "=", open: 58, high: 58.1, low: 58, close: 58.1 },
          { label: "Blended", open: 78, high: 83, low: 32, close: 80, highlight: true, annotation: "Hammer" },
        ]}
      />
    );
  }

  return (
    <figure className="academy-svg-frame">
      <figcaption className="academy-svg-header">
        <span>{caption || "Conceptual Chart Diagram"}</span>
        <span className="academy-svg-tag">Educational Diagram</span>
      </figcaption>
      <svg viewBox="0 0 560 210" className="w-full h-auto block" role="img" aria-label={caption || type}>
        <rect x="0" y="0" width="560" height="210" rx="10" fill="var(--acad-chart-bg-top, #0d1424)" />
        {[45, 90, 135, 175].map((y) => (
          <line key={y} x1="24" y1={y} x2="536" y2={y} stroke="rgba(148,163,184,0.10)" strokeDasharray="3 4" />
        ))}
        {renderDiagramBody(type)}
      </svg>
    </figure>
  );
}

function renderDiagramBody(type: DiagramKind) {
  switch (type) {
    case "currency-quote":
      return (
        <g fontFamily="ui-monospace, monospace">
          <rect x="52" y="42" width="190" height="118" rx="10" fill="rgba(56,189,248,0.08)" stroke="#38bdf8" />
          <text x="147" y="92" textAnchor="middle" fill="#f8fafc" fontSize="28" fontWeight="700">EUR</text>
          <text x="147" y="118" textAnchor="middle" fill="#38bdf8" fontSize="11">BASE CURRENCY (1 UNIT)</text>
          <text x="275" y="100" textAnchor="middle" fill="#94a3b8" fontSize="28">/</text>
          <rect x="308" y="42" width="200" height="118" rx="10" fill="rgba(16,185,129,0.08)" stroke="#10b981" />
          <text x="408" y="92" textAnchor="middle" fill="#f8fafc" fontSize="28" fontWeight="700">USD 1.0852<tspan fill="#f59e0b">4</tspan></text>
          <text x="408" y="118" textAnchor="middle" fill="#10b981" fontSize="11">QUOTE · 4th=Pip · 5th=Pipette</text>
        </g>
      );
    case "bid-ask-spread":
      return (
        <g fontFamily="ui-monospace, monospace">
          <line x1="60" y1="68" x2="500" y2="68" stroke="#f43f5e" strokeWidth="2" />
          <line x1="60" y1="138" x2="500" y2="138" stroke="#10b981" strokeWidth="2" />
          <rect x="60" y="68" width="440" height="70" fill="rgba(245,158,11,0.08)" />
          <text x="72" y="56" fill="#fb7185" fontSize="12" fontWeight="700">ASK 1.08518 — Price You Buy / Close Shorts</text>
          <text x="280" y="107" textAnchor="middle" fill="#fbbf24" fontSize="13" fontWeight="700">SPREAD = 1.8 PIPS (Immediate Cost Hurdle)</text>
          <text x="72" y="162" fill="#34d399" fontSize="12" fontWeight="700">BID 1.08500 — Price You Sell / Chart Candle Default</text>
        </g>
      );
    case "sessions-overlap":
      return (
        <g fontFamily="ui-monospace, monospace" fontSize="11">
          <text x="36" y="34" fill="#94a3b8">UTC HOURS</text>
          <rect x="40" y="52" width="160" height="24" rx="4" fill="rgba(148,163,184,0.22)" stroke="#64748b" />
          <text x="120" y="68" textAnchor="middle" fill="#e2e8f0">Sydney / Tokyo (22–08)</text>
          <rect x="195" y="90" width="180" height="24" rx="4" fill="rgba(56,189,248,0.20)" stroke="#38bdf8" />
          <text x="285" y="106" textAnchor="middle" fill="#e0f2fe">London Session (08–17)</text>
          <rect x="295" y="128" width="215" height="24" rx="4" fill="rgba(16,185,129,0.20)" stroke="#10b981" />
          <text x="402" y="144" textAnchor="middle" fill="#d1fae5">New York Session (13–22)</text>
          <rect x="295" y="45" width="80" height="122" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" strokeDasharray="4 3" />
          <text x="335" y="184" textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="700">OVERLAP PEAK</text>
        </g>
      );
    case "support-resistance":
      return (
        <g>
          <rect x="40" y="38" width="480" height="24" fill="rgba(244,63,94,0.15)" stroke="rgba(244,63,94,0.45)" />
          <text x="52" y="54" fill="#fda4af" fontSize="11" fontWeight="600">RESISTANCE ZONE (Supply Cap)</text>
          <rect x="40" y="146" width="480" height="24" fill="rgba(16,185,129,0.15)" stroke="rgba(16,185,129,0.45)" />
          <text x="52" y="162" fill="#6ee7b7" fontSize="11" fontWeight="600">SUPPORT ZONE (Demand Floor)</text>
          <polyline points="55,146 125,62 195,146 265,62 335,112 405,30 455,44 510,20" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="455" cy="44" r="5" fill="#10b981" />
          <text x="455" y="79" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="600">Polarity Flip</text>
        </g>
      );
    case "trendline":
      return (
        <g>
          <line x1="50" y1="170" x2="495" y2="45" stroke="#10b981" strokeWidth="2" strokeDasharray="5 4" />
          <polyline points="60,164 115,105 160,138 235,72 280,104 375,40 420,66 490,26" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="60" cy="164" r="4.5" fill="#10b981" />
          <circle cx="160" cy="138" r="4.5" fill="#10b981" />
          <circle cx="280" cy="104" r="4.5" fill="#10b981" />
          <circle cx="420" cy="66" r="4.5" fill="#10b981" />
          <text x="290" y="132" fill="#6ee7b7" fontSize="11" fontWeight="600">3rd Touch Validates Ascending Slope</text>
        </g>
      );
    case "market-structure":
      return (
        <g fontFamily="ui-monospace, monospace" fontSize="11">
          <polyline points="45,165 110,95 160,130 245,58 295,94 385,32 455,112 515,148" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <line x1="255" y1="94" x2="490" y2="94" stroke="#f43f5e" strokeDasharray="4 3" />
          <text x="110" y="85" textAnchor="middle" fill="#6ee7b7">HH</text>
          <text x="160" y="148" textAnchor="middle" fill="#94a3b8">HL</text>
          <text x="245" y="48" textAnchor="middle" fill="#6ee7b7">HH</text>
          <text x="295" y="112" textAnchor="middle" fill="#fbbf24">Protected HL</text>
          <text x="385" y="24" textAnchor="middle" fill="#6ee7b7">HH</text>
          <text x="485" y="108" fill="#fda4af" fontWeight="700">CHoCH Break</text>
        </g>
      );
    case "fakeout":
      return (
        <g>
          <line x1="40" y1="76" x2="520" y2="76" stroke="#f59e0b" strokeWidth="1.7" strokeDasharray="5 4" />
          <text x="50" y="66" fill="#fbbf24" fontSize="11" fontWeight="600">Range Resistance</text>
          <polyline points="55,145 120,82 155,44 185,96 245,152" fill="none" stroke="#f43f5e" strokeWidth="2.5" />
          <circle cx="155" cy="44" r="5" fill="#f43f5e" />
          <text x="155" y="32" textAnchor="middle" fill="#fda4af" fontSize="10.5" fontWeight="700">Fakeout Snapback</text>
          <polyline points="295,148 365,68 415,44 450,74 510,32" fill="none" stroke="#10b981" strokeWidth="2.5" />
          <circle cx="450" cy="74" r="5" fill="#10b981" />
          <text x="435" y="100" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="700">Close + Retest Hold</text>
        </g>
      );
    case "supply-demand":
      return (
        <g>
          <rect x="65" y="132" width="120" height="32" fill="rgba(16,185,129,0.16)" stroke="#10b981" />
          <text x="125" y="152" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="700">Fresh Demand Base</text>
          <rect x="185" y="132" width="320" height="32" fill="rgba(16,185,129,0.06)" stroke="rgba(16,185,129,0.28)" strokeDasharray="3 3" />
          <polyline points="45,148 155,146 250,42 330,136 455,34" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="330" cy="136" r="5" fill="#10b981" />
          <text x="330" y="182" textAnchor="middle" fill="#e2e8f0" fontSize="10.5">1st Unmitigated Retest</text>
        </g>
      );
    case "mtf-alignment":
      return (
        <g fontFamily="ui-monospace, monospace" fontSize="11">
          <rect x="38" y="34" width="144" height="132" rx="8" fill="rgba(56,189,248,0.09)" stroke="#38bdf8" />
          <text x="110" y="56" textAnchor="middle" fill="#38bdf8" fontWeight="700">1. DAILY / H4</text>
          <text x="110" y="82" textAnchor="middle" fill="#e2e8f0">Macro Trend</text>
          <text x="110" y="102" textAnchor="middle" fill="#e2e8f0">Major S&amp;R Map</text>
          <text x="110" y="122" textAnchor="middle" fill="#94a3b8">Directional Bias</text>
          <rect x="208" y="34" width="144" height="132" rx="8" fill="rgba(16,185,129,0.09)" stroke="#10b981" />
          <text x="280" y="56" textAnchor="middle" fill="#10b981" fontWeight="700">2. H1 STRUCTURE</text>
          <text x="280" y="82" textAnchor="middle" fill="#e2e8f0">Key Zone Arrival</text>
          <text x="280" y="102" textAnchor="middle" fill="#e2e8f0">Liquidity Test</text>
          <text x="280" y="122" textAnchor="middle" fill="#94a3b8">Pullback Health</text>
          <rect x="378" y="34" width="144" height="132" rx="8" fill="rgba(245,158,11,0.09)" stroke="#f59e0b" />
          <text x="450" y="56" textAnchor="middle" fill="#fbbf24" fontWeight="700">3. M15 TRIGGER</text>
          <text x="450" y="82" textAnchor="middle" fill="#e2e8f0">Close Confirm</text>
          <text x="450" y="102" textAnchor="middle" fill="#e2e8f0">Stop Placement</text>
          <text x="450" y="122" textAnchor="middle" fill="#94a3b8">Exact Lot Size</text>
        </g>
      );
    case "head-shoulders":
      return (
        <g fontSize="10.5">
          <line x1="70" y1="132" x2="490" y2="132" stroke="#f59e0b" strokeDasharray="5 4" strokeWidth="1.8" />
          <polyline points="55,168 125,82 175,132 255,38 335,132 385,84 440,158 465,134 505,182" fill="none" stroke="#f43f5e" strokeWidth="2.5" />
          <text x="125" y="70" textAnchor="middle" fill="#e2e8f0">L Shoulder</text>
          <text x="255" y="28" textAnchor="middle" fill="#fda4af" fontWeight="700">Head</text>
          <text x="385" y="72" textAnchor="middle" fill="#e2e8f0">R Shoulder</text>
          <text x="150" y="150" fill="#fbbf24">Neckline Support</text>
        </g>
      );
    case "inv-head-shoulders":
      return (
        <g fontSize="10.5">
          <line x1="70" y1="78" x2="490" y2="78" stroke="#f59e0b" strokeDasharray="5 4" strokeWidth="1.8" />
          <polyline points="55,42 125,126 175,78 255,172 335,78 385,124 440,48 465,76 505,28" fill="none" stroke="#10b981" strokeWidth="2.5" />
          <text x="125" y="144" textAnchor="middle" fill="#e2e8f0">L Shoulder</text>
          <text x="255" y="190" textAnchor="middle" fill="#6ee7b7" fontWeight="700">Head</text>
          <text x="385" y="144" textAnchor="middle" fill="#e2e8f0">R Shoulder</text>
          <text x="145" y="68" fill="#fbbf24">Neckline Resistance</text>
        </g>
      );
    case "double-top-bottom":
      return (
        <g fontSize="10.5">
          <line x1="40" y1="126" x2="250" y2="126" stroke="#f59e0b" strokeDasharray="4 3" />
          <polyline points="45,165 95,52 145,126 195,54 245,170" fill="none" stroke="#f43f5e" strokeWidth="2.4" />
          <text x="145" y="34" textAnchor="middle" fill="#fda4af" fontWeight="700">Double Top (M)</text>
          <line x1="300" y1="84" x2="515" y2="84" stroke="#f59e0b" strokeDasharray="4 3" />
          <polyline points="305,46 355,156 405,84 455,154 510,38" fill="none" stroke="#10b981" strokeWidth="2.4" />
          <text x="405" y="182" textAnchor="middle" fill="#6ee7b7" fontWeight="700">Double Bottom (W)</text>
        </g>
      );
    case "triple-top-bottom":
      return (
        <g fontSize="10.5">
          <line x1="45" y1="54" x2="510" y2="54" stroke="#f43f5e" strokeDasharray="4 3" />
          <line x1="45" y1="142" x2="510" y2="142" stroke="#f59e0b" strokeDasharray="4 3" />
          <polyline points="55,168 115,56 175,140 245,56 315,140 385,58 455,178" fill="none" stroke="#38bdf8" strokeWidth="2.4" />
          <text x="245" y="38" textAnchor="middle" fill="#fda4af" fontWeight="700">3 Equal Resistance Tests → Breakdown</text>
        </g>
      );
    case "triangle-pattern":
      return (
        <g fontSize="10.5">
          <line x1="70" y1="54" x2="430" y2="54" stroke="#f59e0b" strokeWidth="1.8" />
          <line x1="70" y1="170" x2="430" y2="54" stroke="#10b981" strokeWidth="1.8" />
          <polyline points="75,166 135,56 195,128 255,56 305,94 355,56 410,56 485,22" fill="none" stroke="#38bdf8" strokeWidth="2.4" />
          <text x="225" y="38" textAnchor="middle" fill="#fbbf24" fontWeight="700">Ascending Triangle Compression</text>
        </g>
      );
    case "flag-pennant":
      return (
        <g fontSize="10.5">
          <line x1="210" y1="42" x2="365" y2="82" stroke="#f59e0b" strokeDasharray="4 3" />
          <line x1="210" y1="86" x2="365" y2="126" stroke="#f59e0b" strokeDasharray="4 3" />
          <polyline points="85,178 210,48 255,94 295,66 345,114 395,58 475,24" fill="none" stroke="#10b981" strokeWidth="2.6" />
          <text x="125" y="102" fill="#6ee7b7">Flagpole</text>
          <text x="295" y="146" textAnchor="middle" fill="#fbbf24">Shallow Corrective Flag</text>
        </g>
      );
    case "wedge-pattern":
      return (
        <g fontSize="10.5">
          <line x1="80" y1="138" x2="415" y2="42" stroke="#f59e0b" strokeWidth="1.6" />
          <line x1="120" y1="176" x2="415" y2="56" stroke="#f59e0b" strokeWidth="1.6" />
          <polyline points="85,172 155,118 200,142 270,84 310,100 375,54 445,148" fill="none" stroke="#f43f5e" strokeWidth="2.4" />
          <text x="260" y="34" textAnchor="middle" fill="#fda4af" fontWeight="700">Rising Wedge Decay → Downside Break</text>
        </g>
      );
    case "rectangle-range":
      return (
        <g fontSize="10.5">
          <rect x="70" y="54" width="320" height="96" fill="rgba(148,163,184,0.08)" stroke="#64748b" strokeDasharray="5 4" />
          <polyline points="80,146 135,58 195,146 260,58 320,146 370,58 430,28 455,54 505,24" fill="none" stroke="#38bdf8" strokeWidth="2.4" />
          <text x="230" y="38" textAnchor="middle" fill="#e2e8f0">Balanced Range → Breakout &amp; Retest</text>
        </g>
      );
    case "liquidity-sweep":
      return (
        <g fontSize="10.5">
          <line x1="55" y1="134" x2="465" y2="134" stroke="#f59e0b" strokeDasharray="4 4" />
          <text x="165" y="122" textAnchor="middle" fill="#fbbf24">Equal Lows Liquidity Pool</text>
          <polyline points="60,64 115,134 175,92 225,134 285,84 325,168 375,112 465,38" fill="none" stroke="#10b981" strokeWidth="2.5" />
          <circle cx="325" cy="168" r="5" fill="#38bdf8" />
          <text x="325" y="190" textAnchor="middle" fill="#38bdf8" fontWeight="700">Sweep &amp; Reclaim</text>
        </g>
      );
    case "pullback-retest":
      return (
        <g fontSize="10.5">
          <line x1="55" y1="98" x2="500" y2="98" stroke="#f59e0b" strokeDasharray="4 4" />
          <polyline points="65,168 205,104 280,44 355,96 475,28" fill="none" stroke="#10b981" strokeWidth="2.6" />
          <circle cx="355" cy="96" r="5" fill="#10b981" />
          <text x="355" y="118" textAnchor="middle" fill="#6ee7b7" fontWeight="700">Role-Reversal Retest</text>
        </g>
      );
    case "risk-reward-bar":
      return (
        <g fontFamily="ui-monospace, monospace" fontSize="11">
          <rect x="70" y="34" width="420" height="86" rx="4" fill="rgba(16,185,129,0.16)" stroke="#10b981" />
          <text x="280" y="82" textAnchor="middle" fill="#6ee7b7" fontWeight="700">TARGET REWARD: +2.5R (75 PIPS)</text>
          <rect x="70" y="120" width="420" height="44" rx="4" fill="rgba(244,63,94,0.18)" stroke="#f43f5e" />
          <text x="280" y="147" textAnchor="middle" fill="#fda4af" fontWeight="700">STOP LOSS RISK: -1.0R (30 PIPS)</text>
        </g>
      );
    case "drawdown-asymmetry":
      return (
        <g fontFamily="ui-monospace, monospace" fontSize="10.5">
          <rect x="65" y="128" width="90" height="36" fill="rgba(245,158,11,0.28)" stroke="#f59e0b" />
          <text x="110" y="118" textAnchor="middle" fill="#fbbf24">-10% → +11%</text>
          <rect x="195" y="108" width="90" height="56" fill="rgba(245,158,11,0.38)" stroke="#f59e0b" />
          <text x="240" y="98" textAnchor="middle" fill="#fbbf24">-25% → +33%</text>
          <rect x="325" y="72" width="90" height="92" fill="rgba(244,63,94,0.38)" stroke="#f43f5e" />
          <text x="370" y="62" textAnchor="middle" fill="#fda4af">-50% → +100%</text>
          <rect x="445" y="28" width="75" height="136" fill="rgba(244,63,94,0.58)" stroke="#f43f5e" />
          <text x="482" y="19" textAnchor="middle" fill="#fda4af" fontWeight="700">-80% → +400%</text>
          <text x="280" y="188" textAnchor="middle" fill="#94a3b8">Drawdown Loss % vs. Required Recovery Gain %</text>
        </g>
      );
    case "expectancy-curve":
      return (
        <g fontFamily="ui-monospace, monospace" fontSize="10.5">
          <line x1="65" y1="165" x2="505" y2="165" stroke="#64748b" />
          <line x1="65" y1="30" x2="65" y2="165" stroke="#64748b" />
          <path d="M 85 45 Q 190 122 490 148" fill="none" stroke="#10b981" strokeWidth="2.6" />
          <text x="330" y="88" fill="#6ee7b7" fontWeight="700">Positive Expectancy Region</text>
          <text x="210" y="146" fill="#fda4af">Negative Expectancy Region</text>
          <text x="285" y="188" textAnchor="middle" fill="#94a3b8">Break-Even Frontier: Win Rate vs. Payoff Ratio</text>
        </g>
      );
    case "monte-carlo-fan":
      return (
        <g fontFamily="ui-monospace, monospace" fontSize="10.5">
          <polyline points="55,118 140,94 230,72 340,48 495,28" fill="none" stroke="#10b981" strokeWidth="2" />
          <polyline points="55,118 140,104 230,98 340,78 495,64" fill="none" stroke="#38bdf8" strokeWidth="2.4" />
          <polyline points="55,118 140,136 230,152 340,132 495,116" fill="none" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="4 3" />
          <polyline points="55,118 140,148 230,174 340,182 495,172" fill="none" stroke="#f43f5e" strokeWidth="1.8" />
          <text x="415" y="24" fill="#6ee7b7">95th Pct</text>
          <text x="415" y="58" fill="#38bdf8">Median Path</text>
          <text x="415" y="164" fill="#fda4af">5th Pct Stress</text>
        </g>
      );
    case "strategy-pipeline":
      return (
        <g fontFamily="ui-monospace, monospace" fontSize="10.5">
          {[
            { x: 35, label: "1. REGIME", sub: "Trend / Range" },
            { x: 165, label: "2. LOCATION", sub: "Key S&R / Liq" },
            { x: 295, label: "3. TRIGGER", sub: "Close Confirm" },
            { x: 425, label: "4. RISK & LOG", sub: "Sizing + Audit" },
          ].map((box, i) => (
            <g key={box.label}>
              <rect x={box.x} y="66" width="108" height="72" rx="8" fill="rgba(56,189,248,0.10)" stroke="#38bdf8" />
              <text x={box.x + 54} y="96" textAnchor="middle" fill="#f8fafc" fontWeight="700">{box.label}</text>
              <text x={box.x + 54} y="116" textAnchor="middle" fill="#94a3b8" fontSize="9.5">{box.sub}</text>
              {i < 3 && <line x1={box.x + 108} y1="102" x2={box.x + 130} y2="102" stroke="#10b981" strokeWidth="2" />}
            </g>
          ))}
        </g>
      );
    default:
      return null;
  }
}
