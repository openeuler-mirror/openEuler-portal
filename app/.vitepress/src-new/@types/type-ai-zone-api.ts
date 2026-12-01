import type {
  AiRoadmapStatusT,
  AiRoadmapZoneT,
  AiWorkloadT,
} from './type-ai-zone';

export type AiFrameworkStatusT = 'adapted' | 'testing' | 'planned' | 'unsupported';

export type AiDriverStatusT = 'certified' | 'testing' | 'planned';

export interface AiZoneMetaT {
  osVersions: string[] | null;
  pageSizeOptions: number[] | null;
  frameworks: Array<{
    id: string;
    name: string;
    workload: AiWorkloadT;
    workloadLabel: string;
  }> | null;
  sceneGroups: string[] | null;
}

export interface AiZoneSummaryT {
  cardCount: number;
  vendorCount: number;
  osCertCount: number;
  verifiedFrameworkPairs: number;
  frameworkPairs: number;
  deploySupportCount: number;
}

export interface AiZoneCardsQueryT {
  os?: string;
  framework?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface AiCardOsTagT {
  major: string;
  base: string;
  servicePacks: string[];
}

export interface AiZoneCardT {
  id: string;
  model: string;
  vendor: string;
  chip: string;
  osVersionsShort: string[];
  osTags: AiCardOsTagT[];
  verifiedFrameworks: string[];
  verifiedFrameworkCount: number;
  frameworkCount: number;
  deployPlanCount: number;
}

export interface AiZoneCardsResT {
  total: number;
  page: number;
  pageSize: number;
  items: AiZoneCardT[];
}

export interface AiCardTabCountsT {
  drivers: number;
  frameworks: number;
  deployments: number;
  scenes: number;
}

export interface AiCardDetailT {
  id: string;
  model: string;
  vendor: string;
  chip: string;
  driverName: string;
  driverDisplay: string | null;
  recordedOn: string | null;
  certificationLabel: string;
  osVersions: string[];
  deployPlanCount: number;
  tabCounts: AiCardTabCountsT;
}

export interface AiDriverItemT {
  version: string;
  name: string;
  status: AiDriverStatusT;
  statusLabel: string;
  recommended: boolean;
  osTags: string[];
  sdk: string | null;
  downloadLabel: string | null;
  downloadUrl: string | null;
  certifiedOn: string | null;
}

export interface AiCardDriversResT {
  items: AiDriverItemT[];
}

export interface AiFrameworkItemT {
  id: string;
  name: string;
  workload: AiWorkloadT;
  workloadLabel: string;
  osTags: string[];
  status: AiFrameworkStatusT;
  statusLabel: string;
  statusNote: string;
  canOpenDeploy: boolean;
  actionLabel: string | null;
}

export interface AiCardFrameworksResT {
  items: AiFrameworkItemT[];
}

export interface AiDeployCommandResT {
  osOptions: string[];
  defaultOs: string | null;
  // byOs[os][mode][scene] 为安装部署指导 markdown；null 表示官方无该组合指导。
  byOs: Record<
    string,
    {
      image: { single: string | null; multi: string | null };
      bare: { single: string | null; multi: string | null };
    }
  >;
}

export interface AiDeploymentQuantT {
  id: string;
  name: string;
  recommended: boolean;
  enabled: boolean;
  weightSize: string | null;
  vram: string | null;
  suggestMulti: boolean;
  description: string | null;
  commands: AiDeployCommandResT;
}

export interface AiDeploymentInferT {
  frameworkId: string;
  frameworkName: string;
  quants: AiDeploymentQuantT[];
}

export interface AiDeploymentTrainT {
  frameworkId: string;
  frameworkName: string;
  commands: AiDeployCommandResT;
}

export interface AiDeploymentSizeT {
  modelId: string;
  params: string | null;
  infer: AiDeploymentInferT[];
  train: AiDeploymentTrainT[];
}

export interface AiDeployReportInferT {
  status: string | null;
  maxContext: string | null;
  image: string | null;
  tutorialUrl: string | null;
}

export interface AiDeployReportTrainT {
  status: string | null;
  frameworks: string | null;
  precision: string | null;
  distributed: string | null;
}

export interface AiDeployReportT {
  osVersion: string | null;
  scope: string | null;
  conclusion: string | null;
  env: string[] | null;
  infer: AiDeployReportInferT | null;
  train: AiDeployReportTrainT | null;
  conclusionNote: string | null;
}

export interface AiDeploymentSeriesT {
  seriesId: string;
  name: string;
  paramsSummary: string | null;
  recommendedQuant: { id: string; name: string } | null;
  inferFrameworkCount: number;
  trainFrameworkCount: number;
  sizes: AiDeploymentSizeT[];
  report?: AiDeployReportT | null;
}

export interface AiCardDeploymentsResT {
  total: number;
  items: AiDeploymentSeriesT[];
}

export interface AiSceneListItemT {
  id: string;
  name: string;
  description: string;
  architectures: string[];
  arch: string | null;
  version: string | null;
  size: string | null;
  updatedOn: string | null;
}

export interface AiCardScenesResT {
  groups: Array<{
    scene: string;
    items: AiSceneListItemT[];
  }>;
}

export interface AiSceneStepT {
  sortOrder: number;
  title: string;
  body: string | null;
}

export interface AiSceneLayerT {
  name: string;
  description: string | null;
  version: string | null;
  presence: 'on' | 'half' | 'off';
}

export interface AiSceneDockerfileT {
  label: string;
  osSeries: string | null;
  content: string;
}

export interface AiSceneVariantT {
  os: string;
  arch: string;
  runCommand: string | null;
  buildSteps: AiSceneStepT[];
  verifySteps: AiSceneStepT[];
  layers: AiSceneLayerT[];
  dockerfiles: AiSceneDockerfileT[];
}

export interface AiSceneDetailT {
  id: string;
  name: string;
  scene: string;
  description: string;
  publisher: string | null;
  ports: string | null;
  architectures: string[];
  defaultOs: string | null;
  defaultArch: string;
  osOptions: string[];
  archOptions: Array<{ id: string; enabled: boolean }>;
  tagFilters: {
    os: string[];
    componentVersions: string[];
    architectures: string[];
  };
  tagTotal: number;
  tags: Array<{
    tag: string;
    os: string | null;
    componentVersion: string | null;
    arch: string;
    size: string | null;
    updatedOn: string | null;
    preview: boolean;
    latest: boolean;
    recommended: boolean;
    pullCommand: string;
  }>;
  requirements: Array<{
    item: string;
    value: string | null;
    remark: string | null;
  }>;
  envVars: Array<{
    name: string;
    defaultValue: string | null;
    description: string | null;
  }>;
  buildParams: Array<{
    name: string;
    defaultValue: string | null;
    description: string | null;
    required: string | null;
    example: string | null;
  }>;
  variants: AiSceneVariantT[];
}

export interface AiCardRecordItemT {
  date: string | null;
  type: 'os' | 'framework' | 'model';
  typeLabel: string;
  subject: string;
  detail: string;
}

export interface AiCardRecordsResT {
  id: string;
  model: string;
  vendor: string;
  driverVersionCount: number;
  verifiedFrameworkCount: number;
  snapshotDate: string | null;
  intro: string;
  items: AiCardRecordItemT[];
}

export interface AiRoadmapItemT {
  id: string;
  zone: AiRoadmapZoneT;
  zoneLabel: string;
  title: string;
  description: string;
  status: AiRoadmapStatusT;
  statusLabel: string;
  shownStatus: AiRoadmapStatusT;
  shownStatusLabel: string;
  date: string;
  link: string | null;
}

export interface AiRoadmapResT {
  summary: AiZoneSummaryT;
  zones: Array<{ id: AiRoadmapZoneT; label: string }>;
  calendar: { year: number; month: number };
  years: Array<{
    year: number;
    itemCount: number;
    months: Array<{
      month: number;
      future: boolean;
      next: boolean;
      items: AiRoadmapItemT[] | null;
    }>;
  }>;
}
