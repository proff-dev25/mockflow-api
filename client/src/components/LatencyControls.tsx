import type { LatencyConfig } from '../lib/api';

type Props = {
  value: LatencyConfig;
  onChange: (next: LatencyConfig) => void;
};

function Slider({
  label,
  hint,
  min,
  max,
  step,
  value,
  suffix,
  onChange,
}: {
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  value: number;
  suffix: string;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block space-y-3">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-sm text-[var(--color-text)]">{label}</div>
          <div className="text-xs text-[var(--color-muted)]">{hint}</div>
        </div>
        <div className="font-mono text-sm text-[var(--color-accent)]">
          {value}
          {suffix}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--color-accent)]"
      />
    </label>
  );
}

export function LatencyControls({ value, onChange }: Props) {
  return (
    <div className="space-y-6">
      <Slider
        label="Latency"
        hint="Artificial response delay"
        min={0}
        max={5000}
        step={50}
        value={value.delayMs}
        suffix="ms"
        onChange={(delayMs) => onChange({ ...value, delayMs })}
      />
      <Slider
        label="Error rate"
        hint="Chance of HTTP 500"
        min={0}
        max={100}
        step={1}
        value={value.errorRate}
        suffix="%"
        onChange={(errorRate) => onChange({ ...value, errorRate })}
      />
      <Slider
        label="Timeout rate"
        hint="Chance of HTTP 504"
        min={0}
        max={100}
        step={1}
        value={value.timeoutRate}
        suffix="%"
        onChange={(timeoutRate) => onChange({ ...value, timeoutRate })}
      />
    </div>
  );
}
