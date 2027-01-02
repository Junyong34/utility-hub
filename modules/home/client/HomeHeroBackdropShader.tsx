'use client';

import { MeshGradient, Shader } from 'shaders/react';

/** 크림 지면에서 해 뜨는 색까지. 마지막 색을 더 진하게 바꾸면 글자 대비(4.5:1)를 다시 재야 한다. */
const DAWN_STOPS = [
  { color: '#fffaf2', position: 0 },
  { color: '#ffeccb', position: 0.35 },
  { color: '#ffdcb0', position: 0.65 },
  { color: '#ffcfae', position: 1 },
];

export interface HomeHeroBackdropShaderProps {
  onReady: () => void;
  onUnavailable: () => void;
}

/** 홈 히어로 뒤에서 천천히 움직이는 새벽빛. WebGPU 엔진이 커서 따로 지연 로드한다. */
export function HomeHeroBackdropShader({
  onReady,
  onUnavailable,
}: HomeHeroBackdropShaderProps) {
  return (
    <Shader
      className="size-full"
      colorSpace="srgb"
      disableTelemetry
      maxPixelRatio={1}
      onReady={onReady}
      onUnavailable={onUnavailable}
    >
      <MeshGradient
        stops={DAWN_STOPS}
        count={6}
        smoothness={2.6}
        variation={0}
        swirl={0.15}
        drift={0.7}
        speed={1.2}
        seed={7}
      />
    </Shader>
  );
}
