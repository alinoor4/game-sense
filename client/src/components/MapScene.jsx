import { useEffect, useRef } from 'react';
import { mapScene } from '../lib/3d/scenes.js';
import { createStage, themeColors, webglAvailable } from '../lib/3d/stage.js';

// The 3D view of a lineup map, next to MapStage on the lineup page. It takes the same values as MapStage
// but selects nothing itself: choosing a lineup happens on the 2D map or in the list.
export default function MapScene({ map, selectedId, kind, showCallouts }) {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);

  useEffect(() => {
    const view = mapScene(map, themeColors());
    const stage = createStage(canvasRef.current, view, { orbit: true });
    stageRef.current = { view, stage };
    return () => stage.dispose();
  }, [map]);

  useEffect(() => {
    const { view, stage } = stageRef.current;
    view.update({ selectedId, kind, showCallouts });
    stage.render();
  }, [map, selectedId, kind, showCallouts]);

  return (
    <div className="scene-wrap">
      {!webglAvailable() && <p className="alert">This browser has 3D graphics (WebGL) switched off, so there is no 3D view.</p>}
      <canvas ref={canvasRef} className="scene scene-square" role="img" aria-label={`3D view of ${map.name}`} />
    </div>
  );
}
