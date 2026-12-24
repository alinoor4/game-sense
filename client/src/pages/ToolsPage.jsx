import { usePageTitle } from '../hooks/usePageTitle.js';
import { TOOLS } from '../lib/tools.js';
import Tile from '../components/Tile.jsx';

export default function ToolsPage() {
  usePageTitle('Tools');
  return (
    <div className="container stack">
      <h1>Tools</h1>
      <p className="muted">Try the idea right away. Everything runs in your browser.</p>
      <div className="tiles">
        {TOOLS.map((tool) => (
          <Tile key={tool.path} to={tool.path} art={tool.art} title={tool.title} text={tool.description} foot="Open" />
        ))}
      </div>
    </div>
  );
}
