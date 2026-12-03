export function parseExcalidrawScene(raw, file) {
  let scene;
  try {
    scene = JSON.parse(raw);
  } catch {
    throw new Error(
      `Invalid Excalidraw source ${file}: expected plain JSON. `
      + 'Export Obsidian drawings as .excalidraw JSON; renaming a Markdown file is not enough.',
    );
  }

  if (scene?.type !== 'excalidraw' || !Array.isArray(scene.elements)) {
    throw new Error(`Invalid Excalidraw source ${file}: expected an Excalidraw scene with an elements array.`);
  }

  return scene;
}
