'use client';

import { FlowingGradient, Liquify, Shader } from 'shaders/react';

export interface HomeHeroBackdropShaderProps {
  onReady: () => void;
  onUnavailable: () => void;
}

/** 홈 히어로 뒤에서 흐르는 노을빛 물결. WebGPU 엔진이 커서 따로 지연 로드한다. */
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
      {/* 글자는 잉크색이다. colorC보다 어두운 색을 넣으면 대비(4.5:1)를 다시 재야 한다. */}
      <FlowingGradient
        colorA="#fff0c2"
        colorB="#ffb03a"
        colorC="#ff7a2a"
        colorD="#ffc9ae"
        colorSpace="oklab"
        distortion={0.7}
        speed={1.5}
      />
      {/* 마우스가 지나가면 물결이 밀린다. */}
      <Liquify />
    </Shader>
  );
}
