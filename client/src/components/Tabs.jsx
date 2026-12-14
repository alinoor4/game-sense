import { useId } from 'react';
import ActiveIndicator from './ActiveIndicator.jsx';

// A row of choices with a marker that slides to the picked one. The choices are native radio buttons, so arrow keys work
// and screen readers announce them. options: [value, text, tooltip (optional)]
export default function Tabs({ label, options, value, onChange, disabled }) {
  const name = useId();
  return (
    <div className="tabs has-indicator" role="radiogroup" aria-label={label}>
      <ActiveIndicator activeKey={value} />
      {options.map(([id, text, tooltip]) => (
        <label key={id} className={id === value ? 'tab active' : 'tab'} title={tooltip}>
          <input type="radio" name={name} value={id} checked={id === value} disabled={disabled} onChange={() => onChange(id)} />
          {text}
        </label>
      ))}
    </div>
  );
}
