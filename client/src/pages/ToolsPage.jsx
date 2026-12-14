import { usePageTitle } from '../hooks/usePageTitle.js';
import { TOOLS } from '../lib/tools.js';
import DocRow from '../components/DocRow.jsx';

export default function ToolsPage() {
  usePageTitle('Tools');
  return (
    <div className="container stack">
      <h1>Tools</h1>
      <p className="muted">Try the idea right away. Everything runs in your browser.</p>
      <div className="rows">
        {TOOLS.map((tool) => (
          <DocRow key={tool.path} to={tool.path} title={tool.title}>
            {tool.description}
          </DocRow>
        ))}
      </div>
    </div>
  );
}
