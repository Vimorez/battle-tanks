export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function loadImages(names: string[], basePath: string): Promise<Record<string, HTMLImageElement>> {
  const entries = await Promise.all(
    names.map(async (name) => [name, await loadImage(`${basePath}${name}.png`)] as const)
  );
  return Object.fromEntries(entries);
}