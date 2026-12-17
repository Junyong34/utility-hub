import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { buildRegionTree } from '../domain/region-picker.ts';
import {
  DISTRICT_CODE_PATTERN,
  type DistrictDirectory,
  type DistrictIndex,
  type DistrictIndexEntry,
} from '../domain/district-directory.ts';

export const DEFAULT_DISTRICT_DATA_DIR = path.join(
  process.cwd(),
  'data/apartments/districts'
);

const INDEX_FILE = 'index.json';

function readJson<T extends { schemaVersion: 1 }>(filePath: string): T | null {
  if (!existsSync(filePath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as Partial<T>;
    return parsed.schemaVersion === 1 ? (parsed as T) : null;
  } catch {
    return null;
  }
}

function writeJson(filePath: string, value: unknown): void {
  mkdirSync(path.dirname(filePath), { recursive: true });
  const temp = `${filePath}.${process.pid}.tmp`;
  try {
    writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
    renameSync(temp, filePath);
  } finally {
    rmSync(temp, { force: true });
  }
}

export function readDistrictDirectory(
  districtCode: string,
  dataDir: string = DEFAULT_DISTRICT_DATA_DIR
): DistrictDirectory | null {
  if (!DISTRICT_CODE_PATTERN.test(districtCode)) return null;
  const directory = readJson<DistrictDirectory>(
    path.join(dataDir, `${districtCode}.json`)
  );
  return directory && Array.isArray(directory.complexes) ? directory : null;
}

export function writeDistrictDirectory(
  directory: DistrictDirectory,
  dataDir: string
): void {
  writeJson(path.join(dataDir, `${directory.districtCode}.json`), directory);
}

export function listApartmentDistricts(
  dataDir: string = DEFAULT_DISTRICT_DATA_DIR
): DistrictIndexEntry[] {
  return (
    readJson<DistrictIndex>(path.join(dataDir, INDEX_FILE))?.districts ?? []
  );
}

/** 수집이 끝난 시군구만 골라 화면용 목록을 다시 만든다. */
export function rebuildDistrictIndex(dataDir: string): DistrictIndexEntry[] {
  const districts = readdirSync(dataDir)
    .filter(name => /^\d{5}\.json$/.test(name))
    .sort()
    .flatMap(name => {
      const directory = readDistrictDirectory(name.slice(0, 5), dataDir);
      if (!directory?.complete) return [];
      if (
        directory.districtCode !== name.slice(0, 5) ||
        directory.complexes.some(
          item => item.districtCode !== directory.districtCode
        )
      ) {
        throw new Error(`시군구 코드 불일치: ${name}`);
      }
      const counts = new Map<string, number>();
      for (const { legalDong } of directory.complexes) {
        counts.set(legalDong, (counts.get(legalDong) ?? 0) + 1);
      }
      return [
        {
          dongs: Array.from(counts, ([name, count]) => ({ name, count })).sort(
            (a, b) => a.name.localeCompare(b.name, 'ko')
          ),
          districtCode: directory.districtCode,
          regionLabel: directory.regionLabel,
          asOfDate: directory.asOfDate,
          complexCount: directory.complexes.length,
          locatedCount: directory.complexes.filter(item => item.coordinates)
            .length,
        },
      ];
    });
  buildRegionTree(districts);
  const index: DistrictIndex = { schemaVersion: 1, districts };
  writeJson(path.join(dataDir, INDEX_FILE), index);
  return districts;
}
