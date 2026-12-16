import { getBuildingCoordinates } from './providers/juso/coordinates.ts';
import { findAddresses } from './providers/juso/addresses.ts';
import type { PublicDataCatalogEntry } from '../domain/contract.ts';
import { getCommonCharges } from './providers/data-go-kr/common-charges.ts';
import { listComplexes } from './providers/data-go-kr/complexes.ts';
import {
  getComplexFacilities,
  getComplexProfile,
} from './providers/data-go-kr/complex-info.ts';
import { getRepairReserveCharge } from './providers/data-go-kr/repair-reserve.ts';
import { listApartmentSales } from './providers/data-go-kr/sales.ts';
import { getUsageCharges } from './providers/data-go-kr/usage-charges.ts';

export const PUBLIC_DATA_CATALOG: readonly PublicDataCatalogEntry[] = [
  {
    id: 'D1',
    functionName: 'listComplexes',
    provider: 'data-go-kr',
    version: 'AptListService4',
    specUrl: 'https://www.data.go.kr/data/15057332/openapi.do',
    authEnvKey: 'DATA_GO_KR_SERVICE_KEY',
    quotaGroup: 'apt-list',
  },
  {
    id: 'D2-profile',
    functionName: 'getComplexProfile',
    provider: 'data-go-kr',
    version: 'AptBasisInfoServiceV6',
    specUrl: 'https://www.data.go.kr/data/15058453/openapi.do',
    authEnvKey: 'DATA_GO_KR_SERVICE_KEY',
    quotaGroup: 'apt-basis-info',
  },
  {
    id: 'D2-facilities',
    functionName: 'getComplexFacilities',
    provider: 'data-go-kr',
    version: 'AptBasisInfoServiceV6',
    specUrl: 'https://www.data.go.kr/data/15058453/openapi.do',
    authEnvKey: 'DATA_GO_KR_SERVICE_KEY',
    quotaGroup: 'apt-basis-info',
  },
  {
    id: 'D3',
    functionName: 'listApartmentSales',
    provider: 'data-go-kr',
    version: 'RTMSDataSvcAptTradeDev',
    specUrl: 'https://www.data.go.kr/data/15126468/openapi.do',
    authEnvKey: 'DATA_GO_KR_SERVICE_KEY',
    quotaGroup: 'apt-trade-dev',
  },
  {
    id: 'D4',
    functionName: 'getCommonCharges',
    provider: 'data-go-kr',
    version: 'AptCmnuseManageCostServiceV3',
    specUrl: 'https://www.data.go.kr/data/15057937/openapi.do',
    authEnvKey: 'DATA_GO_KR_SERVICE_KEY',
    quotaGroup: 'apt-common-cost',
  },
  {
    id: 'D5',
    functionName: 'getUsageCharges',
    provider: 'data-go-kr',
    version: 'AptIndvdlzManageCostServiceV3',
    specUrl: 'https://www.data.go.kr/data/15059469/openapi.do',
    authEnvKey: 'DATA_GO_KR_SERVICE_KEY',
    quotaGroup: 'apt-usage-cost',
  },
  {
    id: 'D6',
    functionName: 'getRepairReserveCharge',
    provider: 'data-go-kr',
    version: 'AptRepairsCostServiceV3',
    specUrl: 'https://www.data.go.kr/data/15059160/openapi.do',
    authEnvKey: 'DATA_GO_KR_SERVICE_KEY',
    quotaGroup: 'apt-repair-reserve',
  },
  {
    id: 'J1',
    functionName: 'findAddresses',
    provider: 'juso',
    version: 'addrLinkApi',
    specUrl: 'https://www.data.go.kr/data/15057017/openapi.do',
    authEnvKey: 'JUSO_SEARCH_KEY',
    quotaGroup: 'juso-search',
  },
  {
    id: 'J2',
    functionName: 'getBuildingCoordinates',
    provider: 'juso',
    version: 'addrCoordApi',
    specUrl: 'https://www.data.go.kr/data/15056663/openapi.do',
    authEnvKey: 'JUSO_COORD_KEY',
    quotaGroup: 'juso-coord',
  },
] as const;

export const PUBLIC_DATA_OPERATIONS = {
  listComplexes,
  getComplexProfile,
  getComplexFacilities,
  listApartmentSales,
  getCommonCharges,
  getUsageCharges,
  getRepairReserveCharge,
  findAddresses,
  getBuildingCoordinates,
} as const;
