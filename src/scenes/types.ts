import type { Meta } from "../lib/types";

/** Every scene receives the video meta and the free-form `props` object from its entry in script.json.
 *  Time inside a scene is LOCAL: frame 0 = the scene's `from`. */
export interface SceneProps {
  meta: Meta;
  params: Record<string, unknown>;
}
