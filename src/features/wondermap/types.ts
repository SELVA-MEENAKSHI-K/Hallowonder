/** Map-only types. The map layer knows about coordinates and markers, never about stories. */
export interface MapCity {
  name: string;
  latitude: number;
  longitude: number;
  primary?: boolean;
}
export interface MapDestination {
  id: string;
  label: string;
  country: string;
  countryCode: string;
  city: string;
  latitude: number;
  longitude: number;
  color: string;
  cities: MapCity[];
}
export interface CountryPick {
  name: string;
  iso: string;
  lat: number;
  lon: number;
}
export interface CalendarItem {
  id: string;
  label: string;
  festival: string;
  color: string;
  entries: { month: number; day: number; endMonth?: number; endDay?: number; label: string }[];
}
