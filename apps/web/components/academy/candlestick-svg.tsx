"use client";

import type { OhlcBar } from "@/lib/academy/candlesticks-data";

export function CandlestickSvg({
  bars,
  height = 220,
  title,
  sampleBadge = "Educational Illustration",
}: {
  bars: OhlcBar[];
  height?: number;
  title?: string;
  sampleBadge?: string;
}) {
  if (!bars.length) return null;

  const width = Math.max(320, bars.length * 68 + 64);
  const padTop = 28;
  const padBottom = 34;
  const padLeft = 36;
  const padRight = 24;
  const plotH = height - padTop - padBottom;
  const plotW = width - padLeft - padRight;

  const allHigh = Math.max(...bars.map((b) => b.high));
  const allLow = Math.min(...bars.map((b) => b.low));
  const span = Math.max(10, allHigh - allLow);
  const minVal = allLow - span * 0.12;
  const maxVal = allHigh + span * 0.12;
  const range = maxVal - minVal;

  const yOf = (val: number) => padTop + ((maxVal - val) / range) * plotH;
  const stepX = plotW / bars.length;
  const candleW = Math.min(28, Math.max(12, stepX * 0.46));

  return (
    <figure className="academy-svg-frame">
      {(title || sampleBadge) && (
        <figcaption className="academy-svg-header">
          <span>{title || "Candlestick Geometry"}</span>
          <span className="academy-svg-tag">{sampleBadge}</span>
        </figcaption>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        role="img"
        aria-label={title || "Candlestick OHLC chart diagram"}
      >
        <defs>
          <linearGradient id="acadGridBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--acad-chart-bg-top, #0d1424)" />
            <stop offset="100%" stopColor="var(--acad-chart-bg-bot, #080d18)" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width={width} height={height} rx="10" fill="url(#acadGridBg)" />
        {[0.2, 0.4, 0.6, 0.8].map((frac) => {
          const y = padTop + plotH * frac;
          return (
            <line
              key={frac}
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="var(--acad-grid, rgba(148, 163, 184, 0.12))"
              strokeDasharray="3 4"
            />
          );
        })}

        {bars.map((bar, idx) => {
          const cx = padLeft + stepX * idx + stepX / 2;
          const isBull = bar.close >= bar.open;
          const color = isBull ? "#10b981" : "#f43f5e";
          const yHigh = yOf(bar.high);
          const yLow = yOf(bar.low);
          const yOpen = yOf(bar.open);
          const yClose = yOf(bar.close);
          const bodyTop = Math.min(yOpen, yClose);
          const bodyH = Math.max(2.5, Math.abs(yClose - yOpen));

          return (
            <g key={`${bar.label}-${bar.open}-${bar.high}-${bar.low}-${bar.close}`}>
              {bar.highlight && (
                <rect
                  x={cx - candleW * 0.95}
                  y={Math.max(padTop - 6, yHigh - 8)}
                  width={candleW * 1.9}
                  height={Math.min(plotH + 10, yLow - yHigh + 16)}
                  rx="6"
                  fill="rgba(56, 189, 248, 0.08)"
                  stroke="rgba(56, 189, 248, 0.42)"
                  strokeDasharray="3 3"
                />
              )}
              <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth="2" strokeLinecap="round" />
              <rect
                x={cx - candleW / 2}
                y={bodyTop}
                width={candleW}
                height={bodyH}
                rx="2"
                fill={color}
                stroke={isBull ? "#34d399" : "#fb7185"}
                strokeWidth="1"
              />
              <text
                x={cx}
                y={height - 12}
                textAnchor="middle"
                fill="var(--acad-axis-text, #94a3b8)"
                fontSize="10"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {bar.label}
              </text>
              {bar.annotation && (
                <text
                  x={cx}
                  y={Math.max(15, yHigh - 10)}
                  textAnchor="middle"
                  fill="#38bdf8"
                  fontSize="9.5"
                  fontWeight="600"
                >
                  {bar.annotation}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
