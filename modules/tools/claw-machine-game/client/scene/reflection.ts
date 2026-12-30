import { useThree } from '@react-three/fiber';
import { PMREMGenerator, type Texture, type WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const reflections = new WeakMap<WebGLRenderer, Texture>();

/** 금속과 매끈한 몸통에 비칠 방. 기계 여러 대가 한 장을 함께 쓰고, 화면을 닫을 때 같이 사라진다. */
function reflectionOf(gl: WebGLRenderer): Texture {
  const made = reflections.get(gl);
  if (made) return made;
  const generator = new PMREMGenerator(gl);
  const { texture } = generator.fromScene(new RoomEnvironment(), 0.04);
  generator.dispose();
  reflections.set(gl, texture);
  return texture;
}

export function useReflection(): Texture {
  return useThree(state => reflectionOf(state.gl));
}
