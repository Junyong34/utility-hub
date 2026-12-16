import proj4 from 'proj4';
import { requestJuso, field, type JusoOptions } from './common.ts';

// EPSG:5179 (Korea 2000 / Unified CS). J2 entX is easting, entY northing, in metres.
const utmk =
  '+proj=tmerc +lat_0=38 +lon_0=127.5 +k=0.9996 +x_0=1000000 +y_0=2000000 +ellps=GRS80 +units=m';
export function getBuildingCoordinates(
  query: Record<
    'admCd' | 'rnMgtSn' | 'udrtYn' | 'buldMnnm' | 'buldSlno',
    string
  >,
  options: JusoOptions = {}
) {
  return requestJuso(
    'addrCoordApi',
    query,
    row => {
      const x = Number(field(row.entX)),
        y = Number(field(row.entY));
      if (!(x > 650000 && x < 1500000 && y > 1400000 && y < 2100000))
        throw new Error('Invalid UTM-K');
      const [lng, lat] = proj4(utmk, 'WGS84', [x, y]);
      return { x, y, buildingId: field(row.bdMgtSn, /^\d{25}$/), lat, lng };
    },
    options
  );
}
