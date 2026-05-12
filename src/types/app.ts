// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface MeldungEinreichen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    standort_aufnahme?: GeoLocation; // { lat, long, info }
    groesse_auswahl?: LookupValue;
    schweregrad_auswahl?: LookupValue;
    beschreibung_details?: string;
    behoerde_eingabe?: string;
    zustaendigkeitsbereich_eingabe?: string;
    vorname_melder?: string;
    nachname_melder?: string;
    email_melder?: string;
    telefon_melder?: string;
    foto_aufnahme?: string;
  };
}

export const APP_IDS = {
  MELDUNG_EINREICHEN: '6a02bba3cebe14e427fa9806',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'meldung_einreichen': {
    groesse_auswahl: [{ key: "klein", label: "Klein (bis 20 cm)" }, { key: "mittel", label: "Mittel (20-50 cm)" }, { key: "gross", label: "Groß (über 50 cm)" }],
    schweregrad_auswahl: [{ key: "gering", label: "Gering - keine unmittelbare Gefahr" }, { key: "mittel", label: "Mittel - potenzielle Gefährdung" }, { key: "hoch", label: "Hoch - akute Gefahr" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'meldung_einreichen': {
    'standort_aufnahme': 'geo',
    'groesse_auswahl': 'lookup/select',
    'schweregrad_auswahl': 'lookup/select',
    'beschreibung_details': 'string/textarea',
    'behoerde_eingabe': 'string/text',
    'zustaendigkeitsbereich_eingabe': 'string/text',
    'vorname_melder': 'string/text',
    'nachname_melder': 'string/text',
    'email_melder': 'string/email',
    'telefon_melder': 'string/tel',
    'foto_aufnahme': 'file',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMeldungEinreichen = StripLookup<MeldungEinreichen['fields']>;