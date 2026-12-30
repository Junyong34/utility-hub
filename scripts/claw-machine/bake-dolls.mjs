// 인형을 모두 게임용 GLB 하나로 굽는다.
//   node scripts/claw-machine/bake-dolls.mjs [삼각형 수]
// 한 인형이 메시 하나, 재질 하나다. 색과 그늘은 꼭짓점에 넣고 텍스처는 쓰지 않는다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import {
  CatmullRomCurve3,
  Color,
  LatheGeometry,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { MeshoptEncoder } from 'meshoptimizer';

import { V } from './models/sdf.mjs';
import { SCULPTURES } from './models/sculptures.mjs';

const OUTPUT = 'public/models/claw-machine-game/dolls.glb';
const TARGET_TRIANGLES = Number(process.argv[2] ?? 5000);
const CELL = 0.034;
const POSITION_SCALE = 8000;
/** 색을 1,023단계로 나눠 16비트 칸에 담는다. */
const COLOR_STEPS = 1023;
const COLOR_STEP = 64;
const EYE_COLOR = '#2a1a14';
const BLUSH_COLOR = '#f39a8a';

/** 털은 1, 눈처럼 반짝이는 곳은 0. GLB 색의 네 번째 값에 넣는다. */
const FUR = 1;
const GLOSS = 0;

class MeshData {
  positions = [];
  normals = [];
  colors = [];
  indices = [];

  vertex(position, normal, color, fur) {
    this.positions.push(...position);
    this.normals.push(...normal);
    this.colors.push(color.r, color.g, color.b, fur);
    return this.positions.length / 3 - 1;
  }

  addGeometry(geometry, color, fur) {
    const { position, normal } = geometry.attributes;
    const first = this.positions.length / 3;
    for (let i = 0; i < position.count; i += 1)
      this.vertex(
        [position.getX(i), position.getY(i), position.getZ(i)],
        [normal.getX(i), normal.getY(i), normal.getZ(i)],
        color,
        fur
      );
    for (const index of geometry.index.array) this.indices.push(first + index);
  }
}

/** 오목한 곳을 어둡게 한다. 실시간 그림자로는 안 보이는 접힌 자리가 살아난다. */
function occlusion(model, point, normal) {
  let blocked = 0;
  for (let i = 1; i <= 5; i += 1) {
    const reach = i * 0.055;
    const free = model.f(...V.add(point, V.mul(normal, reach)));
    blocked += Math.max(0, reach - free) / 2 ** i;
  }
  return Math.max(0.5, 1 - blocked * 7);
}

/** 색 경계에서 삼각형을 잘라 무늬가 톱니처럼 보이지 않게 한다. */
function sculptBody({ model, min, max, cell = CELL }) {
  const { P, T } = model.mesh(min, max, cell);
  const normals = P.map(p => model.n(...p));
  const colors = P.map((p, i) => model.col(...p, normals[i]));
  const vertices = [];
  const indices = [];
  const known = new Map();
  const vertex = (point, color) => {
    const key = point * 16 + color;
    if (!known.has(key)) {
      known.set(key, vertices.length);
      vertices.push({ point: P[point], normal: normals[point], color });
    }
    return known.get(key);
  };
  const cuts = new Map();
  const cut = (a, b) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (cuts.has(key)) return cuts.get(key);
    let [from, to] = [P[a], P[b]];
    for (let i = 0; i < 7; i += 1) {
      const middle = V.mul(V.add(from, to), 0.5);
      if (model.col(...middle, model.n(...middle)) === colors[a]) from = middle;
      else to = middle;
    }
    const point = V.mul(V.add(from, to), 0.5);
    P.push(point);
    normals.push(model.n(...point));
    cuts.set(key, P.length - 1);
    return P.length - 1;
  };

  for (let t = 0; t < T.length; t += 3) {
    const corner = [T[t], T[t + 1], T[t + 2]];
    const color = corner.map(i => colors[i]);
    if (color[0] === color[1] && color[1] === color[2]) {
      indices.push(...corner.map(i => vertex(i, color[0])));
      continue;
    }
    const edge = [0, 1, 2].map(i =>
      color[i] === color[(i + 1) % 3] ? -1 : cut(corner[i], corner[(i + 1) % 3])
    );
    if (edge.every(point => point >= 0)) {
      const middle = P.length;
      P.push(
        V.mul(
          corner.reduce((sum, i) => V.add(sum, P[i]), [0, 0, 0]),
          1 / 3
        )
      );
      normals.push(model.n(...P[middle]));
      for (let i = 0; i < 3; i += 1)
        indices.push(
          ...[
            corner[i],
            edge[i],
            middle,
            corner[i],
            middle,
            edge[(i + 2) % 3],
          ].map(point => vertex(point, color[i]))
        );
      continue;
    }
    const i = [0, 1, 2].find(
      k => color[k] !== color[(k + 1) % 3] && color[k] !== color[(k + 2) % 3]
    );
    const [j, h] = [(i + 1) % 3, (i + 2) % 3];
    const [x, y] = [edge[i], edge[h]];
    indices.push(
      ...[corner[i], x, y].map(point => vertex(point, color[i])),
      ...[x, corner[j], corner[h], x, corner[h], y].map(point =>
        vertex(point, color[j])
      )
    );
  }
  return { vertices, indices };
}

function simplify({ vertices, indices }, budget) {
  const positions = new Float32Array(vertices.flatMap(v => v.point));
  const attributes = new Float32Array(vertices.flatMap(v => v.normal));
  const [kept] = MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(indices),
    positions,
    3,
    attributes,
    3,
    [0.35, 0.35, 0.35],
    null,
    Math.min(budget * 3, indices.length),
    0.05,
    []
  );
  return kept;
}

/** 뿌리가 넓고 끝이 둥근 이빨, 발톱, 가시 */
function spike([from, to, radius], segments) {
  const start = new Vector3(...from);
  const direction = new Vector3(...to).sub(start);
  const length = direction.length();
  const geometry = new LatheGeometry(
    [
      [radius, -0.02],
      [radius * 0.72, 0.5 * length],
      [radius * 0.3, 0.9 * length],
      [0, length],
    ].map(point => new Vector2(...point)),
    segments
  );
  geometry.applyQuaternion(
    new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      direction.normalize()
    )
  );
  return geometry.translate(...from);
}

function addEye(data, [point, size, yaw]) {
  const place = (radius, at, scale, color) => {
    const geometry = new SphereGeometry(1, radius, Math.round(radius * 0.7));
    geometry.scale(...scale).translate(...at);
    geometry.rotateY(yaw).translate(...point);
    data.addGeometry(geometry, color, GLOSS);
  };
  const [x, y, z] = size;
  place(14, [0, 0, 0], size, new Color(EYE_COLOR));
  place(
    8,
    [x * 0.3, y * 0.38, z * 0.82],
    [x * 0.3, x * 0.3, z * 0.3],
    new Color('#ffffff')
  );
}

function addBlush(data, [point, size, yaw]) {
  const geometry = new SphereGeometry(1, 16, 6).scale(...size);
  geometry.rotateY(yaw).translate(...point);
  data.addGeometry(geometry, new Color(BLUSH_COLOR), FUR);
}

function bake(sculpture) {
  const { model, palette } = sculpture;
  const paint = palette.map(color => new Color(color));
  const data = new MeshData();
  for (const [points, radius, color] of model.lines) {
    const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)));
    data.addGeometry(new TubeGeometry(curve, 14, radius, 5), paint[color], FUR);
  }
  for (const cone of model.cones)
    data.addGeometry(spike(cone, cone[2] > 0.1 ? 7 : 5), paint[cone[3]], FUR);
  for (const eye of model.balls) addEye(data, eye);
  for (const blush of model.blushes) addBlush(data, blush);

  const body = sculptBody(sculpture);
  const budget =
    (sculpture.triangles ?? TARGET_TRIANGLES) - data.indices.length / 3;
  const moved = new Map();
  for (const index of simplify(body, budget)) {
    if (!moved.has(index)) {
      const { point, normal, color } = body.vertices[index];
      const shade = paint[color]
        .clone()
        .multiplyScalar(occlusion(model, point, normal));
      moved.set(index, data.vertex(point, normal, shade, FUR));
    }
    data.indices.push(moved.get(index));
  }
  return data;
}

/** 압축이 잘되게 삼각형과 꼭짓점의 순서를 바꾼다. */
function reorder(data) {
  const indices = Uint32Array.from(data.indices);
  const [places, count] = MeshoptEncoder.reorderMesh(indices, true, true);
  const move = (values, size) => {
    const moved = new Float32Array(count * size);
    places.forEach((to, from) => {
      if (to >= count) return;
      for (let i = 0; i < size; i += 1)
        moved[to * size + i] = values[from * size + i];
    });
    return moved;
  };
  return {
    positions: move(data.positions, 3),
    normals: move(data.normals, 3),
    colors: move(data.colors, 4),
    indices,
  };
}

/**
 * 꼭짓점 하나를 20바이트에 담고 meshopt로 압축한다.
 * 서버가 이 파일을 따로 압축하지 않아서 파일 안에서 줄인다.
 */
function writeGlb(dolls) {
  const json = {
    asset: { version: '2.0', generator: 'bake-dolls.mjs' },
    extensionsUsed: ['KHR_mesh_quantization', 'EXT_meshopt_compression'],
    extensionsRequired: ['KHR_mesh_quantization', 'EXT_meshopt_compression'],
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  const chunks = [];
  let offset = 0;
  /** 압축을 풀었을 때의 크기. 실제로 담지는 않는다. */
  let plainOffset = 0;
  const view = (array, target, byteStride) => {
    const size = byteStride ?? array.BYTES_PER_ELEMENT;
    const count = array.byteLength / size;
    const mode = byteStride ? 'ATTRIBUTES' : 'TRIANGLES';
    const bytes = MeshoptEncoder.encodeGltfBuffer(
      new Uint8Array(array.buffer),
      count,
      size,
      mode
    );
    const padding = Buffer.alloc((4 - (bytes.length % 4)) % 4);
    json.bufferViews.push({
      buffer: 1,
      byteOffset: plainOffset,
      byteLength: array.byteLength,
      target,
      ...(byteStride && { byteStride }),
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0,
          byteOffset: offset,
          byteLength: bytes.length,
          byteStride: size,
          count,
          mode,
        },
      },
    });
    chunks.push(bytes, padding);
    offset += bytes.length + padding.length;
    plainOffset += Math.ceil(array.byteLength / 4) * 4;
    return json.bufferViews.length - 1;
  };
  const accessor = value => json.accessors.push(value) - 1;

  for (const [name, baked] of Object.entries(dolls)) {
    const data = reorder(baked);
    const count = data.positions.length / 3;
    const positions = new Int16Array(count * 4);
    const normals = new Int8Array(count * 4);
    const min = [32767, 32767, 32767];
    const max = [-32768, -32768, -32768];
    for (let i = 0; i < count; i += 1)
      for (let axis = 0; axis < 3; axis += 1) {
        const value = Math.round(data.positions[i * 3 + axis] * POSITION_SCALE);
        positions[i * 4 + axis] = value;
        normals[i * 4 + axis] = Math.round(data.normals[i * 3 + axis] * 127);
        min[axis] = Math.min(min[axis], value);
        max[axis] = Math.max(max[axis], value);
      }
    // 눈에 안 보이는 아래 자리를 비우면 압축이 더 잘된다.
    const colors = Uint16Array.from(
      data.colors,
      value => Math.round(Math.min(1, value) * COLOR_STEPS) * COLOR_STEP
    );
    const mesh = {
      name,
      primitives: [
        {
          attributes: {
            POSITION: accessor({
              bufferView: view(positions, 34962, 8),
              componentType: 5122,
              count,
              type: 'VEC3',
              min,
              max,
            }),
            NORMAL: accessor({
              bufferView: view(normals, 34962, 4),
              componentType: 5120,
              normalized: true,
              count,
              type: 'VEC3',
            }),
            COLOR_0: accessor({
              bufferView: view(colors, 34962, 8),
              componentType: 5123,
              normalized: true,
              count,
              type: 'VEC4',
            }),
          },
          indices: accessor({
            bufferView: view(Uint16Array.from(data.indices), 34963),
            componentType: 5123,
            count: data.indices.length,
            type: 'SCALAR',
          }),
        },
      ],
    };
    json.scenes[0].nodes.push(json.nodes.length);
    json.nodes.push({
      name,
      mesh: json.meshes.push(mesh) - 1,
      scale: [1, 1, 1].map(one => one / POSITION_SCALE),
    });
    console.log(`${name}: 삼각형 ${data.indices.length / 3}, 꼭짓점 ${count}`);
  }

  json.buffers.push(
    { byteLength: offset },
    {
      byteLength: plainOffset,
      extensions: { EXT_meshopt_compression: { fallback: true } },
    }
  );
  const text = JSON.stringify(json);
  const head = Buffer.from(
    text + ' '.repeat((4 - (Buffer.byteLength(text) % 4)) % 4)
  );
  const header = Buffer.alloc(20);
  const total = 12 + 8 + head.length + 8 + offset;
  [0x46546c67, 2, total, head.length, 0x4e4f534a].forEach((value, i) =>
    header.writeUInt32LE(value, i * 4)
  );
  const body = Buffer.alloc(8);
  body.writeUInt32LE(offset, 0);
  body.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, head, body, ...chunks]);
}

await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);
const dolls = Object.fromEntries(
  Object.entries(SCULPTURES).map(([name, sculpt]) => [name, bake(sculpt())])
);
mkdirSync(dirname(OUTPUT), { recursive: true });
const glb = writeGlb(dolls);
writeFileSync(OUTPUT, glb);
console.log(`${OUTPUT}: ${(glb.length / 1024).toFixed(0)}KB`);
