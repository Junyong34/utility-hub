import ImageResponse from '@takumi-rs/image-response';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import React from 'react';
import { createBrandMarkDataUri, createBrandMarkSvg } from '../config/brand.ts';

const ASSET_DIR = path.join(process.cwd(), 'public', 'asset');
const FAVICON_PATH = path.join(process.cwd(), 'app', 'favicon.ico');

async function renderPng(size, options) {
  const image = React.createElement('img', {
    src: createBrandMarkDataUri(options),
    width: size,
    height: size,
    style: { width: size, height: size },
  });
  const response = new ImageResponse(image, {
    width: size,
    height: size,
    format: 'png',
  });
  return Buffer.from(await response.arrayBuffer());
}

/** PNG를 그대로 담는 ICO 컨테이너(6바이트 헤더 + 이미지당 16바이트 항목) */
function createIco(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = header.length;
  images.forEach(({ size, data }, index) => {
    const entry = 6 + index * 16;
    header.writeUInt8(size, entry);
    header.writeUInt8(size, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });

  return Buffer.concat([header, ...images.map(({ data }) => data)]);
}

const png16 = await renderPng(16, { small: true });
const png32 = await renderPng(32);
const png48 = await renderPng(48);

const assets = {
  'logo.svg': `${createBrandMarkSvg()}\n`,
  'logo.png': await renderPng(1024),
  'favicon-16x16.png': png16,
  'favicon-32x32.png': png32,
  'android-icon-48x48.png': png48,
  'ms-icon-70x70.png': await renderPng(70, { fullBleed: true }),
  'apple-icon-152x152.png': await renderPng(152, { fullBleed: true }),
  'apple-icon.png': await renderPng(192, { fullBleed: true }),
};

for (const [filename, data] of Object.entries(assets)) {
  await writeFile(path.join(ASSET_DIR, filename), data);
}

await writeFile(
  FAVICON_PATH,
  createIco([
    { size: 16, data: png16 },
    { size: 32, data: png32 },
    { size: 48, data: png48 },
  ])
);

console.log([...Object.keys(assets), 'favicon.ico'].join('\n'));
