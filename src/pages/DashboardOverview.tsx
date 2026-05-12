import { useDashboardData } from '@/hooks/useDashboardData';
import type { MeldungEinreichen } from '@/types/app';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { LivingAppsService } from '@/services/livingAppsService';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { MeldungEinreichenDialog } from '@/components/dialogs/MeldungEinreichenDialog';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconMapPin, IconRuler,
  IconAlertTriangle, IconUser, IconPhoto, IconMail, IconPhone,
  IconBuildingCommunity,
} from '@tabler/icons-react';

const APPGROUP_ID = '6a02bbf973fd7479193f0472';
const REPAIR_ENDPOINT = '/claude/build/repair';

const SEVERITY_ORDER = ['hoch', 'mittel', 'gering', undefined];

const SEVERITY_CONFIG: Record<string, { label: string; color: string; badgeClass: string; headerClass: string }> = {
  hoch: {
    label: 'Hoch — Akute Gefahr',
    color: 'text-red-600',
    badgeClass: 'bg-red-100 text-red-700 border-red-200',
    headerClass: 'bg-red-50 border-red-200',
  },
  mittel: {
    label: 'Mittel — Potenzielle Gefährdung',
    color: 'text-amber-600',
    badgeClass: 'bg-amber-100 text-amber-700 border-amber-200',
    headerClass: 'bg-amber-50 border-amber-200',
  },
  gering: {
    label: 'Gering — Keine unmittelbare Gefahr',
    color: 'text-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    headerClass: 'bg-emerald-50 border-emerald-200',
  },
  unbekannt: {
    label: 'Unbekannt',
    color: 'text-muted-foreground',
    badgeClass: 'bg-muted text-muted-foreground border-border',
    headerClass: 'bg-muted/40 border-border',
  },
};

const SIZE_LABELS: Record<string, string> = {
  klein: 'Klein (bis 20 cm)',
  mittel: 'Mittel (20–50 cm)',
  gross: 'Groß (über 50 cm)',
};

export default function DashboardOverview() {
  const { meldungEinreichen, loading, error, fetchAll } = useDashboardData();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<MeldungEinreichen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MeldungEinreichen | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map: Record<string, MeldungEinreichen[]> = {};
    for (const m of meldungEinreichen) {
      const key = m.fields.schweregrad_auswahl?.key ?? 'unbekannt';
      if (!map[key]) map[key] = [];
      map[key].push(m);
    }
    return map;
  }, [meldungEinreichen]);

  const countHoch = grouped['hoch']?.length ?? 0;
  const countMittel = grouped['mittel']?.length ?? 0;
  const countGering = grouped['gering']?.length ?? 0;
  const countGesamt = meldungEinreichen.length;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteMeldungEinreichenEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  const openCreate = () => {
    setEditRecord(null);
    setDialogOpen(true);
  };

  const openEdit = (m: MeldungEinreichen) => {
    setEditRecord(m);
    setDialogOpen(true);
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Schlagloch-Meldungen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Alle gemeldeten Straßenschäden im Überblick</p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <IconPlus size={16} className="mr-2 shrink-0" />
          Neue Meldung
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Gesamt"
          value={String(countGesamt)}
          description="Meldungen"
          icon={<IconAlertCircle size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Akut"
          value={String(countHoch)}
          description="Hoher Schweregrad"
          icon={<IconAlertTriangle size={18} className="text-red-500" />}
        />
        <StatCard
          title="Potenzielle Gefahr"
          value={String(countMittel)}
          description="Mittlerer Schweregrad"
          icon={<IconAlertTriangle size={18} className="text-amber-500" />}
        />
        <StatCard
          title="Geringer Schaden"
          value={String(countGering)}
          description="Kein unmittelbares Risiko"
          icon={<IconAlertTriangle size={18} className="text-emerald-500" />}
        />
      </div>

      {/* Kanban-style columns by severity */}
      {countGesamt === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 rounded-2xl border border-dashed border-border">
          <IconAlertCircle size={48} className="text-muted-foreground" stroke={1.5} />
          <div className="text-center">
            <p className="font-semibold text-foreground">Keine Meldungen vorhanden</p>
            <p className="text-sm text-muted-foreground mt-1">Erstelle die erste Schlagloch-Meldung.</p>
          </div>
          <Button onClick={openCreate} size="sm">
            <IconPlus size={14} className="mr-1" /> Meldung erstellen
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SEVERITY_ORDER.filter(k => k !== undefined).map((severityKey) => {
            const key = severityKey as string;
            const cfg = SEVERITY_CONFIG[key] ?? SEVERITY_CONFIG['unbekannt'];
            const items = grouped[key] ?? [];
            return (
              <div key={key} className={`rounded-2xl border ${cfg.headerClass} overflow-hidden flex flex-col`}>
                {/* Column Header */}
                <div className={`px-4 py-3 border-b ${cfg.headerClass} flex items-center justify-between`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`font-semibold text-sm truncate ${cfg.color}`}>{cfg.label}</span>
                  </div>
                  <Badge className={`${cfg.badgeClass} border text-xs font-bold shrink-0 ml-2`} variant="outline">
                    {items.length}
                  </Badge>
                </div>

                {/* Cards */}
                <div className="flex flex-col gap-3 p-3 min-h-[120px] bg-background/60">
                  {items.length === 0 && (
                    <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                      Keine Meldungen
                    </div>
                  )}
                  {items.map((m) => {
                    const isExpanded = expandedId === m.record_id;
                    const sizeKey = m.fields.groesse_auswahl?.key;
                    const sizeLabel = sizeKey ? (SIZE_LABELS[sizeKey] ?? m.fields.groesse_auswahl?.label ?? '—') : '—';
                    const name = [m.fields.vorname_melder, m.fields.nachname_melder].filter(Boolean).join(' ') || null;
                    return (
                      <div
                        key={m.record_id}
                        className="bg-card rounded-xl border border-border shadow-sm overflow-hidden"
                      >
                        {/* Card top: photo + info */}
                        <div
                          className="flex gap-3 p-3 cursor-pointer"
                          onClick={() => setExpandedId(isExpanded ? null : m.record_id)}
                        >
                          {/* Thumbnail */}
                          <div className="shrink-0 w-16 h-16 rounded-lg bg-muted overflow-hidden flex items-center justify-center">
                            {m.fields.foto_aufnahme ? (
                              <img
                                src={m.fields.foto_aufnahme}
                                alt="Foto"
                                className="w-full h-full object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                              />
                            ) : (
                              <IconPhoto size={24} className="text-muted-foreground" stroke={1.5} />
                            )}
                          </div>
                          {/* Main info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-1">
                              <div className="min-w-0">
                                {m.fields.standort_aufnahme?.info ? (
                                  <p className="text-sm font-medium text-foreground line-clamp-2 leading-tight">
                                    {m.fields.standort_aufnahme.info}
                                  </p>
                                ) : m.fields.standort_aufnahme ? (
                                  <p className="text-sm font-medium text-foreground">
                                    {m.fields.standort_aufnahme.lat.toFixed(5)}, {m.fields.standort_aufnahme.long.toFixed(5)}
                                  </p>
                                ) : (
                                  <p className="text-sm text-muted-foreground italic">Kein Standort</p>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {sizeKey && (
                                <span className="inline-flex items-center gap-0.5 text-xs bg-secondary text-secondary-foreground rounded-full px-2 py-0.5">
                                  <IconRuler size={10} className="shrink-0" />
                                  {sizeLabel}
                                </span>
                              )}
                              {m.fields.behoerde_eingabe && (
                                <span className="inline-flex items-center gap-0.5 text-xs bg-secondary text-secondary-foreground rounded-full px-2 py-0.5 max-w-[130px]">
                                  <IconBuildingCommunity size={10} className="shrink-0" />
                                  <span className="truncate">{m.fields.behoerde_eingabe}</span>
                                </span>
                              )}
                            </div>
                            {m.fields.beschreibung_details && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {m.fields.beschreibung_details}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Expanded detail */}
                        {isExpanded && (
                          <div className="px-3 pb-3 space-y-2 border-t border-border pt-3">
                            {name && (
                              <div className="flex items-center gap-2 text-sm">
                                <IconUser size={14} className="text-muted-foreground shrink-0" />
                                <span className="font-medium">{name}</span>
                              </div>
                            )}
                            {m.fields.email_melder && (
                              <div className="flex items-center gap-2 text-sm">
                                <IconMail size={14} className="text-muted-foreground shrink-0" />
                                <a href={`mailto:${m.fields.email_melder}`} className="text-primary hover:underline truncate">
                                  {m.fields.email_melder}
                                </a>
                              </div>
                            )}
                            {m.fields.telefon_melder && (
                              <div className="flex items-center gap-2 text-sm">
                                <IconPhone size={14} className="text-muted-foreground shrink-0" />
                                <a href={`tel:${m.fields.telefon_melder}`} className="text-primary hover:underline">
                                  {m.fields.telefon_melder}
                                </a>
                              </div>
                            )}
                            {m.fields.standort_aufnahme && (
                              <div className="flex items-center gap-2 text-sm">
                                <IconMapPin size={14} className="text-muted-foreground shrink-0" />
                                <a
                                  href={`https://www.openstreetmap.org/?mlat=${m.fields.standort_aufnahme.lat}&mlon=${m.fields.standort_aufnahme.long}&zoom=17`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline text-xs"
                                >
                                  Auf Karte anzeigen
                                </a>
                              </div>
                            )}
                            {m.fields.zustaendigkeitsbereich_eingabe && (
                              <div className="flex items-start gap-2 text-sm">
                                <IconBuildingCommunity size={14} className="text-muted-foreground shrink-0 mt-0.5" />
                                <span className="text-muted-foreground">{m.fields.zustaendigkeitsbereich_eingabe}</span>
                              </div>
                            )}
                            {m.fields.foto_aufnahme && (
                              <a
                                href={m.fields.foto_aufnahme}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block rounded-lg overflow-hidden mt-2 border border-border"
                              >
                                <img
                                  src={m.fields.foto_aufnahme}
                                  alt="Foto des Schlaglochs"
                                  className="w-full max-h-48 object-cover"
                                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                />
                              </a>
                            )}
                          </div>
                        )}

                        {/* Action buttons — always visible */}
                        <div className="flex gap-1 px-3 pb-3 pt-1 border-t border-border justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={(e) => { e.stopPropagation(); openEdit(m); }}
                          >
                            <IconPencil size={13} className="shrink-0 mr-1" />
                            Bearbeiten
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                            onClick={(e) => { e.stopPropagation(); setDeleteTarget(m); }}
                          >
                            <IconTrash size={13} className="shrink-0 mr-1" />
                            Löschen
                          </Button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add new button at bottom of column */}
                  <button
                    onClick={openCreate}
                    className="flex items-center justify-center gap-2 w-full py-2 rounded-lg border border-dashed border-border text-sm text-muted-foreground hover:bg-muted/40 transition-colors"
                  >
                    <IconPlus size={14} className="shrink-0" />
                    Meldung hinzufügen
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <MeldungEinreichenDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateMeldungEinreichenEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createMeldungEinreichenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['MeldungEinreichen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['MeldungEinreichen']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Meldung löschen"
        description={`Soll diese Schlagloch-Meldung wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
