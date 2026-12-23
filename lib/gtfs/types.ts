export interface GtfsDirectoryRoute {
  id: string
  code: string
  title: string
  subtitle: string
}

export interface GtfsDirectoryStop {
  id: string
  code: string
  title: string
  lat: number
  lng: number
}

export interface GtfsDirectoryResult {
  routes: GtfsDirectoryRoute[]
  stops: GtfsDirectoryStop[]
}

export interface GtfsDatasetSummary {
  agencyName: string
  publisher: string | null
  feedVersion: string | null
  feedStartDate: string | null
  feedEndDate: string | null
  feedLang: string | null
  source: string | null
  importedAt: string
  stops: number
  routes: number
  trips: number
  stopTimes: number
  shapePoints: number
  demoCorridors: number
  demoStops: number
}
