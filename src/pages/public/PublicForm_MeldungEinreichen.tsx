import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { IconChevronDown, IconCrosshair, IconLoader2 } from '@tabler/icons-react';
import { GeoMapPicker } from '@/components/GeoMapPicker';
import { lookupKey } from '@/lib/formatters';

// Empty PROXY_BASE → relative URLs (dashboard and form-proxy share the domain).
const PROXY_BASE = '';
const APP_ID = '6a02bba3cebe14e427fa9806';
const SUBMIT_PATH = `/rest/apps/${APP_ID}/records`;
const ALTCHA_SCRIPT_SRC = 'https://cdn.jsdelivr.net/npm/altcha/dist/altcha.min.js';

async function submitPublicForm(fields: Record<string, unknown>, captchaToken: string) {
  const res = await fetch(`${PROXY_BASE}/api${SUBMIT_PATH}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Captcha-Token': captchaToken,
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || 'Submission failed');
  }
  return res.json();
}


function cleanFields(fields: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value == null) continue;
    if (typeof value === 'object' && !Array.isArray(value) && 'key' in (value as any)) {
      cleaned[key] = (value as any).key;
    } else if (Array.isArray(value)) {
      cleaned[key] = value.map(item =>
        typeof item === 'object' && item !== null && 'key' in item ? item.key : item
      );
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export default function PublicFormMeldungEinreichen() {
  const [fields, setFields] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoFromPhoto, setGeoFromPhoto] = useState(false);
  const [showCoords, setShowCoords] = useState(false);
  const captchaRef = useRef<HTMLElement | null>(null);

  function handleMapMove(field: string, lat: number, lng: number) {
    setFields(f => ({ ...f, [field]: { ...(f[field] ?? {}), lat, long: lng } }));
  }

  async function geoLocate(field: string) {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFields(f => ({ ...f, [field]: { lat: pos.coords.latitude, long: pos.coords.longitude, info: '' } }));
        setGeoFromPhoto(false);
        setLocating(false);
      },
      () => { setLocating(false); }
    );
  }

  // Load the ALTCHA web component script once per page.
  useEffect(() => {
    if (document.querySelector(`script[src="${ALTCHA_SCRIPT_SRC}"]`)) return;
    const s = document.createElement('script');
    s.src = ALTCHA_SCRIPT_SRC;
    s.defer = true;
    document.head.appendChild(s);
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    const qIdx = hash.indexOf('?');
    if (qIdx === -1) return;
    const params = new URLSearchParams(hash.slice(qIdx + 1));
    const prefill: Record<string, any> = {};
    params.forEach((value, key) => { prefill[key] = value; });
    if (Object.keys(prefill).length) setFields(prev => ({ ...prefill, ...prev }));
  }, []);

  function readCaptchaToken(): string | null {
    const el = captchaRef.current as any;
    if (!el) return null;
    return el.value || el.getAttribute('value') || null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = readCaptchaToken();
    if (!token) {
      setError('Bitte warte auf die Spam-Prüfung und versuche es erneut.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitPublicForm(cleanFields(fields), token);
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Etwas ist schiefgelaufen. Bitte versuche es erneut.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-md">
          <div className="h-16 w-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <svg className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold">Vielen Dank!</h2>
          <p className="text-muted-foreground">Deine Eingabe wurde erfolgreich übermittelt.</p>
          <Button variant="outline" className="mt-4" onClick={() => { setSubmitted(false); setFields({}); }}>
            Weitere Eingabe
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-foreground">Meldung einreichen — Formular</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card rounded-xl border border-border p-6 shadow-md">
          <div className="space-y-2">
            <Label htmlFor="standort_aufnahme">Standort</Label>
            <div className="space-y-3">
              <Button type="button" variant="outline" className="w-full" disabled={locating} onClick={() => geoLocate("standort_aufnahme")}>
                {locating ? <IconLoader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <IconCrosshair className="h-4 w-4 mr-1.5" />}
                Aktuellen Standort verwenden
              </Button>
              {geoFromPhoto && fields.standort_aufnahme && (
                <p className="text-xs text-primary italic">Standort aus Foto übernommen</p>
              )}
              {fields.standort_aufnahme?.info && (
                <p className="text-sm text-muted-foreground break-words whitespace-normal">
                  {fields.standort_aufnahme.info}
                </p>
              )}
              {fields.standort_aufnahme?.lat != null && fields.standort_aufnahme?.long != null && (
                <GeoMapPicker
                  lat={fields.standort_aufnahme.lat}
                  lng={fields.standort_aufnahme.long}
                  onChange={(lat, lng) => handleMapMove("standort_aufnahme", lat, lng)}
                />
              )}
              <button type="button" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors" onClick={() => setShowCoords(v => !v)}>
                {showCoords ? 'Koordinaten verbergen' : 'Koordinaten anzeigen'}
                <IconChevronDown className={`h-3 w-3 transition-transform ${showCoords ? "rotate-180" : ""}`} />
              </button>
              {showCoords && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs text-muted-foreground">Breitengrad</Label>
                    <Input type="number" step="any"
                      value={fields.standort_aufnahme?.lat ?? ''}
                      onChange={e => {
                        const v = e.target.value;
                        setFields(f => ({ ...f, standort_aufnahme: { ...(f.standort_aufnahme as any ?? {}), lat: v ? Number(v) : undefined } }));
                      }}
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Längengrad</Label>
                    <Input type="number" step="any"
                      value={fields.standort_aufnahme?.long ?? ''}
                      onChange={e => {
                        const v = e.target.value;
                        setFields(f => ({ ...f, standort_aufnahme: { ...(f.standort_aufnahme as any ?? {}), long: v ? Number(v) : undefined } }));
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="groesse_auswahl">Größe</Label>
            <div role="radiogroup" className="flex flex-wrap gap-1.5">
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.groesse_auswahl) === 'klein'}
                onClick={() => setFields(f => ({ ...f, groesse_auswahl: (lookupKey(f.groesse_auswahl) === 'klein' ? undefined : 'klein') as any }))}
                className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.groesse_auswahl) === 'klein'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                Klein (bis 20 cm)
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.groesse_auswahl) === 'mittel'}
                onClick={() => setFields(f => ({ ...f, groesse_auswahl: (lookupKey(f.groesse_auswahl) === 'mittel' ? undefined : 'mittel') as any }))}
                className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.groesse_auswahl) === 'mittel'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                Mittel (20-50 cm)
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.groesse_auswahl) === 'gross'}
                onClick={() => setFields(f => ({ ...f, groesse_auswahl: (lookupKey(f.groesse_auswahl) === 'gross' ? undefined : 'gross') as any }))}
                className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.groesse_auswahl) === 'gross'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                Groß (über 50 cm)
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="schweregrad_auswahl">Schweregrad</Label>
            <div role="radiogroup" className="flex flex-wrap gap-1.5">
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.schweregrad_auswahl) === 'gering'}
                onClick={() => setFields(f => ({ ...f, schweregrad_auswahl: (lookupKey(f.schweregrad_auswahl) === 'gering' ? undefined : 'gering') as any }))}
                className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.schweregrad_auswahl) === 'gering'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                Gering - keine unmittelbare Gefahr
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.schweregrad_auswahl) === 'mittel'}
                onClick={() => setFields(f => ({ ...f, schweregrad_auswahl: (lookupKey(f.schweregrad_auswahl) === 'mittel' ? undefined : 'mittel') as any }))}
                className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.schweregrad_auswahl) === 'mittel'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                Mittel - potenzielle Gefährdung
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.schweregrad_auswahl) === 'hoch'}
                onClick={() => setFields(f => ({ ...f, schweregrad_auswahl: (lookupKey(f.schweregrad_auswahl) === 'hoch' ? undefined : 'hoch') as any }))}
                className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.schweregrad_auswahl) === 'hoch'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                Hoch - akute Gefahr
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="beschreibung_details">Beschreibung</Label>
            <Textarea
              id="beschreibung_details"
              value={fields.beschreibung_details ?? ''}
              onChange={e => setFields(f => ({ ...f, beschreibung_details: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="behoerde_eingabe">Zuständige Behörde</Label>
            <Input
              id="behoerde_eingabe"
              value={fields.behoerde_eingabe ?? ''}
              onChange={e => setFields(f => ({ ...f, behoerde_eingabe: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zustaendigkeitsbereich_eingabe">Zuständigkeitsbereich</Label>
            <Input
              id="zustaendigkeitsbereich_eingabe"
              value={fields.zustaendigkeitsbereich_eingabe ?? ''}
              onChange={e => setFields(f => ({ ...f, zustaendigkeitsbereich_eingabe: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vorname_melder">Vorname</Label>
            <Input
              id="vorname_melder"
              value={fields.vorname_melder ?? ''}
              onChange={e => setFields(f => ({ ...f, vorname_melder: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nachname_melder">Nachname</Label>
            <Input
              id="nachname_melder"
              value={fields.nachname_melder ?? ''}
              onChange={e => setFields(f => ({ ...f, nachname_melder: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email_melder">E-Mail-Adresse</Label>
            <Input
              id="email_melder"
              type="email"
              value={fields.email_melder ?? ''}
              onChange={e => setFields(f => ({ ...f, email_melder: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="telefon_melder">Telefonnummer</Label>
            <Input
              id="telefon_melder"
              value={fields.telefon_melder ?? ''}
              onChange={e => setFields(f => ({ ...f, telefon_melder: e.target.value }))}
            />
          </div>

          <altcha-widget
            ref={captchaRef as any}
            challengeurl={`${PROXY_BASE}/api/_challenge?path=${encodeURIComponent(SUBMIT_PATH)}`}
            auto="onsubmit"
            hidefooter
          />

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Wird gesendet...' : 'Absenden'}
          </Button>
        </form>

        <p className="text-xs text-muted-foreground text-center mt-4">
          Powered by Klar
        </p>
      </div>
    </div>
  );
}
