import React, { useEffect, useState } from 'react';

export interface BootStep {
  label: string;
  ready: boolean;
}

/** Opening screen. Each line ticks when that data has actually arrived. */
export const BootScreen: React.FC<{ steps: BootStep[]; onDone: () => void }> = ({ steps, onDone }) => {
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);

  // Walk down the list, waiting for each step but never longer than the cap below
  useEffect(() => {
    if (shown >= steps.length || !steps[shown].ready) return;
    const t = setTimeout(() => setShown((n) => n + 1), 170);
    return () => clearTimeout(t);
  }, [shown, steps]);

  useEffect(() => {
    const cap = setTimeout(() => setLeaving(true), 3000);
    return () => clearTimeout(cap);
  }, []);

  useEffect(() => {
    if (shown < steps.length) return;
    const t = setTimeout(() => setLeaving(true), 350);
    return () => clearTimeout(t);
  }, [shown, steps.length]);

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(onDone, 450);
    return () => clearTimeout(t);
  }, [leaving, onDone]);

  const percent = Math.round((shown / steps.length) * 100);

  return (
    <button type="button" className={`bp-boot ${leaving ? 'leaving' : ''}`} onClick={() => setLeaving(true)}>
      <span className="bp-orb bp-boot-orb" />
      <span className="bp-boot-list">
        {steps.map((step, i) => (
          <span key={step.label} className="bp-boot-row">
            <span>{step.label}</span>
            <span>{i < shown ? 'OK' : i === shown ? '…' : ''}</span>
          </span>
        ))}
      </span>
      <span className="bp-label bp-boot-skip">Click to skip</span>
      <span className="bp-boot-pct">{percent}%</span>
      <span className="bp-boot-bar" style={{ transform: `scaleX(${percent / 100})` }} />
    </button>
  );
};
