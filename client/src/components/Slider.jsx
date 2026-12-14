import { useId } from 'react';

// A range slider with its label and a readout (or number field) above it. The track fills up to the value.
export default function Slider({ label, readout, value, min, max, step, onChange }) {
  const id = useId();
  const number = Number(value) || 0;
  const fill = Math.max(0, Math.min(1, (number - min) / (max - min))) * 100;
  return (
    <div className="slider">
      <div className="slider-head">
        <label htmlFor={id}>{label}</label>
        {readout}
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={number} style={{ '--fill': `${fill}%` }} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
