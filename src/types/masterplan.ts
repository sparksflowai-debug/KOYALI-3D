export interface PlotData {
  id: string;
  plotNumber: number;
  label: string;
  side: 'east' | 'west';
  isIrregular: boolean;
  polygon: [number, number][];
  centroid: [number, number];
  roadAccessPoint: [number, number];
  roadEdge: [[number, number], [number, number]];
  frontageFt: number;
  rearFt: number;
  depthFt: number;
  depthLeftFt: number;
  depthRightFt: number;
  frontageM: number;
  depthM: number;
  dimensionsLabel: string;
  areaSqFt: number;
  areaSqM: number;
  drawingPrintedAreaSqFt: number;
  drawingPrintedAreaSqM: number;
  facingDirection: string;
  facingCardinal: string;
  roadWidthFt: number;
  roadWidthM: number;
  developmentStatus: string;
  availabilityStatus: string;
  price: number | null;
  priceLabel: string;
  associatedBuilding: string | null;
  associatedBuildingStyle: string | null;
  verificationFlags: string[];
}

export interface MasterplanData {
  project: {
    name: string;
    subtitle: string;
    location: string;
    landReference: string;
    sourcePdf: string;
    drawingScale: string;
    extractionMethod: string;
    pdfUnitsPerFoot: number;
    feetToMeters: number;
    roadBearingDegEastOfNorth: number;
    totalPlots: number;
    eastSidePlots: number;
    westSidePlots: number;
    conceptualDemoHouses: number;
  };
  siteMetrics: {
    outerBoundaryAreaSqFt: number;
    outerBoundaryAreaSqM: number;
    outerBoundaryAreaAcres: number;
    totalNetPlotAreaSqFt: number;
    totalNetPlotAreaSqM: number;
    totalDrawingPrintedAreaSqFt: number;
    totalDrawingPrintedAreaSqM: number;
    roadAreaSqFt: number;
    roadAreaSqM: number;
    roadLengthFt: number;
    roadLengthM: number;
    roadWidthFt: number;
    roadWidthM: number;
    roadLoadingRatio: number;
    actualPlotPlusRoadSqFt: number;
    note: string;
  };
  outerBoundary: [number, number][];
  roadPolygon: [number, number][];
  roadEdges: {
    southEast: [number, number];
    southWest: [number, number];
    northEast: [number, number];
    northWest: [number, number];
    centerSouth: [number, number];
    centerNorth: [number, number];
  };
  plots: PlotData[];
}

export type NavigationMode = 'aerial' | 'walk' | 'focus' | 'topdown' | 'tour';
export type LightingMode = 'day' | 'golden' | 'night';
export type GraphicsQuality = keyof typeof import('../three/profile').profiles;
export type PlotSurfaceStyle = 'alternating' | 'grass';
export type PlotFilter = 'all' | 'east' | 'west' | 'standard' | 'irregular' | 'houses';
