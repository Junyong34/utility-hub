import { requestJuso, field, type JusoOptions } from './common.ts';
export function findAddresses(keyword: string, options: JusoOptions = {}) {
  return requestJuso(
    'addrLinkApi',
    { keyword },
    row => ({
      road: field(row.roadAddrPart1),
      dong: field(row.emdNm),
      buildingName: typeof row.bdNm === 'string' ? row.bdNm.trim() : '',
      jibun: typeof row.jibunAddr === 'string' ? row.jibunAddr.trim() : '',
      buildingId: field(row.bdMgtSn, /^\d{25}$/),
      query: {
        admCd: field(row.admCd, /^\d{10}$/),
        rnMgtSn: field(row.rnMgtSn, /^\d{12}$/),
        udrtYn: field(row.udrtYn, /^[01]$/),
        buldMnnm: field(row.buldMnnm, /^\d+$/),
        buldSlno: field(row.buldSlno, /^\d+$/),
      },
    }),
    options
  );
}
