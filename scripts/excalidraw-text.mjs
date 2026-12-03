// Runs in the browser used by the legacy Excalidraw exporter.
export function prepareTextElements(elements) {
  const fonts = {
    1: 'Virgil, "Segoe UI Emoji", sans-serif',
    2: 'Helvetica, "Segoe UI Emoji", sans-serif',
    3: 'Cascadia, "Segoe UI Emoji", monospace',
  };
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  return elements.map((element) => {
    if (element.type !== 'text' || Number.isFinite(element.baseline)) {
      return element;
    }

    // Modern scenes omit the baseline required by @excalidraw/utils@0.1.2.
    // Its baseline is measured from the top of the entire multiline box.
    context.font = `${element.fontSize}px ${fonts[element.fontFamily] || fonts[1]}`;
    const metrics = context.measureText(element.text);
    const ascent = metrics.fontBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent;
    const lines = element.text.replace(/\r\n?/g, '\n').split('\n').length;
    const lineHeight = element.height / lines;
    const baseline = element.height - (lineHeight - ascent - descent) / 2 - descent;

    return { ...element, baseline };
  });
}
