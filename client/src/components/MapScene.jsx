import { useEffect, useRef } from 'react';
import { mapScene } from '../lib/3d/scenes.js';
import { createStage, themeColors, webglAvailable } from '../lib/3d/stage.js';
import { MAP_OVERVIEW } from '../lib/3d/world.js';

// The 3D view of a lineup map, next to MapStage on the lineup page. It takes the same values as MapStage
// but selects nothing itself: choosing a lineup happens on the 2D map or in the list.
export default function MapScene({ map, selectedId, kind, showCallouts, resets }) {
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

  // Reset on the page: show the whole map again, also when only the camera was moved (update() re-aims on a new selection).
  useEffect(() => {
    if (!resets) return;
    const { view, stage } = stageRef.current;
    const { position, target } = MAP_OVERVIEW;
    view.camera.position.set(position.x, position.y, position.z);
    view.target.set(target.x, target.y, target.z);
    view.camera.lookAt(view.target);
    stage.render();
  }, [resets]);

  return (
    <div className="scene-wrap">
      {!webglAvailable() && <p className="alert">This browser has 3D graphics (WebGL) switched off, so there is no 3D view.</p>}
      <canvas ref={canvasRef} className="scene scene-square" role="img" aria-label={`3D view of ${map.name}`} />
      {/* the camera jumps to another lineup at once; a short dip softens that */}
      <span key={selectedId ?? 'all'} className="scene-dip" aria-hidden="true" />
    </div>
  );
}
