import { useState } from 'react';
import { ChevronDown, ChevronUp, Moon, Sun, Sunrise, Trash2, Volume2, X } from 'lucide-react';
import {
  CameraAngleMode,
  GameSettings,
  GraphicsPreset,
  HudSnapshot,
  LightingMood,
} from '../game/types';
import { restoreBackup } from '../game/rules';
import { saveUnavailable } from '../game/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  snap: HudSnapshot;
  getBackup: () => string;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onSetRadioVolume: (v: number) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

const PRESETS: Array<{ id: GraphicsPreset; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'low', label: 'Low' },
  { id: 'balanced', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'ultra', label: 'Ultra' },
];

const CAMERAS: Array<{ id: CameraAngleMode; label: string }> = [
  { id: 'iso', label: 'Iso' },
  { id: 'chase', label: 'Chase' },
  { id: 'hood', label: 'Hood' },
  { id: 'drone', label: 'Drone' },
];

const MOODS: Array<{ id: LightingMood; label: string; icon: typeof Sun }> = [
  { id: 'golden', label: 'Golden', icon: Sunrise },
  { id: 'noon', label: 'Noon', icon: Sun },
  { id: 'dusk', label: 'Dusk', icon: Moon },
];

function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between gap-3 w-full py-1.5 text-left cursor-pointer group"
    >
      <span className="text-xs sm:text-[13px] font-semibold text-[#e2e8f0] group-hover:text-white transition-colors">
        {label}
      </span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[#38bdf8]' : 'bg-white/15'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
            checked ? 'translate-x-4.5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  accent = 'accent-[#f5b027]',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display: string;
  accent?: string;
  onChange: (next: number) => void;
}) {
  return (
    <label className="block">
      <div className="flex items-center justify-between mb-1 text-xs font-semibold text-[#cbd5e1]">
        <span>{label}</span>
        <span className="tabular-nums text-[#f8fafc]">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-full h-1.5 rounded-lg bg-white/12 cursor-pointer ${accent}`}
      />
    </label>
  );
}

export function SettingsModal({
  snap,
  getBackup,
  onUpdateSettings,
  onSetRadioVolume,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const s = snap.settings;
  const [showMore, setShowMore] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  const handleExportSave = async () => {
    try {
      const raw = getBackup();
      const encoded = btoa(unescape(encodeURIComponent(raw)));
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(encoded);
        setSaveNotice('Backup copied to clipboard.');
      } else {
        setSaveNotice('Clipboard unavailable.');
      }
    } catch {
      setSaveNotice('Could not export save.');
    }
  };

  const handleApplyImport = () => {
    const pasted = importText.trim();
    if (!pasted) {
      setSaveNotice('Paste a backup code first.');
      return;
    }
    try {
      const decoded = decodeURIComponent(escape(atob(pasted)));
      if (!restoreBackup(decoded)) {
        setSaveNotice('Storage unavailable. Backup was not restored.');
        return;
      }
      window.location.reload();
    } catch {
      setSaveNotice('Invalid backup code.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(11, 17, 24, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div
        className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-2xl border border-white/12 p-5 text-[#f7f2e8] shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#18222d' }}
      >
        {/* Minimal Header */}
        <div className="shrink-0 flex items-center justify-between pb-3.5 border-b border-white/10">
          <h2 className="text-lg font-extrabold tracking-tight text-white">Settings</h2>
          <button
            type="button"
            aria-label="Close Settings"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/16 flex items-center justify-center text-[#cbd5e1] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Single-Column Body */}
        <div className="flex-1 min-h-0 overflow-y-auto py-4 space-y-4 pr-0.5">
          {/* Audio */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#94a3b8]">
              <Volume2 className="w-3.5 h-3.5" />
              <span>Sound</span>
            </div>
            <SliderRow
              label="Master"
              value={Math.round(s.masterVolume * 100)}
              min={0}
              max={100}
              display={`${Math.round(s.masterVolume * 100)}%`}
              onChange={(v) => onUpdateSettings({ masterVolume: v / 100 })}
            />
            <SliderRow
              label="Sound Effects"
              value={Math.round(s.sfxVolume * 100)}
              min={0}
              max={100}
              display={`${Math.round(s.sfxVolume * 100)}%`}
              onChange={(v) => onUpdateSettings({ sfxVolume: v / 100 })}
            />
            <SliderRow
              label="Lofi Radio"
              value={Math.round(snap.radioVolume * 100)}
              min={0}
              max={100}
              display={`${Math.round(snap.radioVolume * 100)}%`}
              accent="accent-[#38bdf8]"
              onChange={(v) => onSetRadioVolume(v / 100)}
            />
          </div>

          <div className="h-px bg-white/8" />

          {/* Visuals & Camera */}
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                Graphics
              </div>
              <div className="grid grid-cols-5 gap-1 rounded-xl bg-black/25 p-1">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdateSettings({ graphicsPreset: p.id })}
                    className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      s.graphicsPreset === p.id
                        ? 'bg-[#f59e0b] text-[#111827] shadow-sm'
                        : 'text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                  Time of Day
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1">
                  {MOODS.map((m) => {
                    const Icon = m.icon;
                    const active = s.mood === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        title={m.label}
                        aria-label={m.label}
                        onClick={() => onUpdateSettings({ mood: m.id })}
                        className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          active ? 'bg-[#f59e0b] text-[#111827]' : 'text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                  Camera
                </div>
                <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/25 p-1">
                  {CAMERAS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onUpdateSettings({ cameraMode: c.id })}
                      className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        s.cameraMode === c.id ? 'bg-[#b8372b] text-white' : 'text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="h-px bg-white/8" />

          {/* Everyday Gameplay & Accessibility Switches */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                  Difficulty
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/25 p-1">
                  {(['standard', 'hardcore'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onUpdateSettings({ difficulty: d })}
                      className={`py-1.5 rounded-lg text-[11px] font-bold capitalize cursor-pointer transition-colors ${
                        s.difficulty === d
                          ? d === 'hardcore'
                            ? 'bg-[#dc2626] text-white'
                            : 'bg-[#f59e0b] text-[#111827]'
                          : 'text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#94a3b8] mb-1.5">
                  Traffic
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1">
                  {(['off', 'light', 'busy'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onUpdateSettings({ trafficDensity: d })}
                      className={`py-1.5 rounded-lg text-[11px] font-bold capitalize cursor-pointer transition-colors ${
                        s.trafficDensity === d ? 'bg-[#38bdf8] text-[#082f49]' : 'text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-1 divide-y divide-white/6">
              <SwitchRow
                label="Falling Snow"
                checked={s.fallingSnow}
                onChange={(v) => onUpdateSettings({ fallingSnow: v })}
              />
              <SwitchRow
                label="Reduced Motion"
                checked={s.reducedMotion}
                onChange={(v) => onUpdateSettings({ reducedMotion: v })}
              />
              <SwitchRow
                label="Audio Subtitles"
                checked={s.audioSubtitles}
                onChange={(v) => onUpdateSettings({ audioSubtitles: v })}
              />
            </div>
          </div>

          {/* Quiet Collapsible More Options (Power-user & TV/Accessibility extras) */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#94a3b8] hover:text-white cursor-pointer"
            >
              {showMore ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>More Options</span>
            </button>

            {showMore && (
              <div className="mt-3 rounded-xl bg-black/20 p-3.5 space-y-3 border border-white/8">
                <SliderRow
                  label="Steering Sensitivity"
                  value={Math.round(s.steerSensitivity * 100)}
                  min={60}
                  max={150}
                  step={5}
                  display={`${s.steerSensitivity.toFixed(2)}×`}
                  onChange={(v) => onUpdateSettings({ steerSensitivity: v / 100 })}
                />
                <div className="divide-y divide-white/6">
                  <SwitchRow
                    label="Minimap"
                    checked={s.showMinimap}
                    onChange={(v) => onUpdateSettings({ showMinimap: v })}
                  />
                  <SwitchRow
                    label="High Contrast"
                    checked={s.highContrast}
                    onChange={(v) => onUpdateSettings({ highContrast: v })}
                  />
                  <SwitchRow
                    label="Colorblind Filter"
                    checked={s.colorblindMode}
                    onChange={(v) => onUpdateSettings({ colorblindMode: v })}
                  />
                  <SwitchRow
                    label="TV Safe Margin (5%)"
                    checked={s.tvSafeMargin}
                    onChange={(v) => onUpdateSettings({ tvSafeMargin: v })}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleExportSave}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-[11px] font-bold cursor-pointer"
                  >
                    Copy Backup
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setImportOpen((v) => {
                        if (v) setSaveNotice('');
                        return !v;
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-[11px] font-bold cursor-pointer"
                  >
                    Restore Backup
                  </button>
                  {__PLATFORM__ === 'standalone' && <PWAInstallButton />}
                </div>

                {saveUnavailable() && (
                  <p role="status">Autosave unavailable. Copy a backup before leaving.</p>
                )}
                {importOpen && (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={importText}
                      onChange={(e) => setImportText(e.target.value)}
                      placeholder="Paste backup code..."
                      className="flex-1 min-w-0 rounded-lg bg-[#0f1720] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#38bdf8]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyImport}
                      className="px-3 py-1.5 rounded-lg bg-[#0ea5e9] hover:bg-[#38bdf8] text-[#082f49] text-xs font-extrabold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                )}

                {saveNotice && (
                  <div className="text-[11px] font-semibold text-[#fde68a]" role="status">
                    {saveNotice}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Clean Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2 pt-3.5 border-t border-white/10">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#fca5a5]/80 hover:text-[#fca5a5] hover:bg-[#7f1d1d]/30 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Save
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-[#dc2626] hover:bg-[#ef4444] text-xs font-extrabold text-white cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1.5 rounded-lg text-xs font-semibold text-[#94a3b8] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-[#b8372b] hover:bg-[#a02c22] text-sm font-bold text-white shadow cursor-pointer transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
