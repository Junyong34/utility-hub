/**
 * 재질의 무늬를 캔버스에 그린다. 트럭 장면과 짐 그림 스크립트가 함께 쓴다.
 * 스크립트는 이 파일만 브라우저로 보내므로 다른 모듈을 import하지 않는다.
 */
type Random = () => number;

/** 같은 씨앗은 같은 무늬가 된다. */
export function createRandom(seed = 7): Random {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function toCanvas(
  size: number,
  draw: (context: CanvasRenderingContext2D, size: number) => void
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) draw(context, size);
  return canvas;
}

export function drawWoodGrain(
  { color, lineColor = '#000000' }: { color: string; lineColor?: string },
  random: Random
) {
  return toCanvas(1024, (context, size) => {
    context.fillStyle = color;
    context.fillRect(0, 0, size, size);
    context.strokeStyle = lineColor;
    for (let line = 0; line < 260; line++) {
      const y = random() * size;
      const wave = 3 + random() * 10;
      const bend = 3 + random() * 6;
      const phase = random() * 6;
      context.globalAlpha = 0.04 + random() * 0.16;
      context.lineWidth = 0.6 + random() * 3.5;
      context.beginPath();
      for (let x = 0; x <= size; x += 16)
        context.lineTo(x, y + Math.sin((x / size) * bend + phase) * wave);
      context.stroke();
    }
  });
}

/** 골판지와 단프라의 세로 골. u축을 따라 이어지고 v축으로 되풀이된다. */
export function drawFlutes(
  {
    color,
    lineColor = '#000000',
    lines = 1,
    lineAlpha = 1,
    specks = 0,
  }: {
    color: string;
    lineColor?: string;
    lines?: number;
    lineAlpha?: number;
    specks?: number;
  },
  random: Random
) {
  return toCanvas(1024, (context, size) => {
    context.fillStyle = color;
    context.fillRect(0, 0, size, size);
    context.fillStyle = lineColor;
    for (let line = 0; line < lines; line++) {
      context.globalAlpha = lineAlpha * (0.7 + random() * 0.6);
      context.fillRect(0, (line / lines) * size, size, size / lines / 2);
    }
    for (let speck = 0; speck < specks; speck++) {
      context.globalAlpha = 0.05 + random() * 0.2;
      context.fillRect(
        random() * size,
        random() * size,
        2 + random() * 9,
        1 + random() * 1.5
      );
    }
  });
}

/** 천의 짜임. 색이 아니라 요철로 쓴다. */
export function drawWeave(random: Random) {
  return toCanvas(512, (context, size) => {
    const image = context.createImageData(size, size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const thread =
          Math.sin((x * Math.PI) / 4) * Math.sin((y * Math.PI) / 4);
        const value = 128 + 60 * thread + (random() - 0.5) * 90;
        image.data.set([value, value, value, 255], (y * size + x) * 4);
      }
    context.putImageData(image, 0, 0);
  });
}
