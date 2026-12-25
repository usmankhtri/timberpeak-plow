import { useState } from 'react';
import { Moon, Sun, Sunrise, X } from 'lucide-react';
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
  onToggleMute: () => void;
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
  onToggleMute,
  getBackup,
  onUpdateSettings,
  onSetRadioVolume,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const s = snap.settings;
  const [tab, setTab] = useState('Driving');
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

  function toggle(key: keyof GameSettings, label: string) {
    return <SwitchRow label={label} checked={!!s[key]} onChange={v => onUpdateSettings({[key]:v})}/>;
  }
  function options(key: keyof GameSettings, label: string, choices: {id:string;label:string}[]) {
    return <label className="select-row">{label}
      <select value={String(s[key])} onChange={e => onUpdateSettings({[key]:e.target.value})}>
        {choices.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </label>;
  }
  function slider(key: 'cameraShake'|'steerSensitivity'|'masterVolume'|'sfxVolume', label: string) {
    const n = Math.round(s[key]*100);
    return <SliderRow label={label} min={key === 'steerSensitivity' ? 60 : 0} max={key === 'steerSensitivity' ? 150 : 100}
      value={n} display={n+'%'} onChange={v => onUpdateSettings({[key]:v/100})}/>;
  }

  return <div className="shade" role="dialog" aria-modal="true" aria-label="Settings">
    <div className="panel">
      <header><h2>Settings</h2><span>Changes save automatically</span>
        <button className="glass" aria-label="Close settings" onClick={onClose}><X/></button>
      </header>
      <div className="panel-content">
        <nav aria-label="Settings categories">{['Driving','Display','Sound','Accessibility','Save'].map(name =>
          <button key={name} aria-pressed={tab === name} onClick={() => {setTab(name); setConfirmReset(false);}}>{name}</button>)}</nav>
        <section key={tab} className="preferences">
          {tab === 'Driving' && <>
            {options('cameraMode','Camera',CAMERAS)}
            {options('difficulty','Difficulty',[{id:'standard',label:'Standard'},{id:'hardcore',label:'Hardcore'}])}
            {options('trafficDensity','Traffic',['off','light','busy'].map(id => ({id,label:id})))}
            {slider('steerSensitivity','Steering sensitivity')}
            {toggle('invertReverse','Invert reverse steering')}
            {toggle('autoUnstuck','Automatically free a stuck truck')}
            {snap.melterUnlocked && toggle('autoMelt','Auto-melt loose snow for cash')}
          </>}
          {tab === 'Display' && <>
            {options('graphicsPreset','Graphics',PRESETS)}
            {options('mood',snap.run ? 'Lighting after Powder Rush' : 'Lighting',MOODS)}
            {toggle('fallingSnow','Falling snow')}
            {toggle('bloomEnabled','Light bloom')}
            {toggle('showSellArrow','Direction arrow')}
            {toggle('showMinimap','Desktop minimap')}
            {toggle('floatingPopups','Floating rewards')}
            <SliderRow label="Field of view offset" min={-8} max={12} value={s.fovOffset} display={s.fovOffset+'°'} onChange={v => onUpdateSettings({fovOffset:v})}/>
          </>}
          {tab === 'Sound' && <>
            <SwitchRow label="Mute game" checked={snap.muted} onChange={onToggleMute}/>
            {slider('masterVolume','Master volume')}
            {slider('sfxVolume','Effects')}
            <SliderRow label="Radio volume" min={0} max={100} value={Math.round(snap.radioVolume*100)} display={Math.round(snap.radioVolume*100)+'%'} onChange={v => onSetRadioVolume(v/100)}/>
            {toggle('audioSubtitles','Sound captions')}
          </>}
          {tab === 'Accessibility' && <>
            {toggle('reducedMotion','Reduce motion')}
            {toggle('highContrast','High contrast')}
            {toggle('colorblindMode','Alternative colors')}
            {toggle('audioSubtitles','Sound captions')}
            {toggle('tvSafeMargin','Extra screen margins')}
            {slider('cameraShake','Camera shake')}
          </>}
          {tab === 'Save' && <>
            <h3>Local progress</h3>
            <p>{saveUnavailable() ? 'Storage unavailable. Export a backup before leaving.' : 'Copy a backup code to transfer your progress to another device.'}</p>
            <div className="pair">
              <button className="glass" onClick={handleExportSave}>Copy backup</button>
              <button className="glass" onClick={() => setImportOpen(!importOpen)}>Import code</button>
            </div>
            {importOpen && <><textarea aria-label="Backup code" value={importText} onChange={e => setImportText(e.target.value)}/>
            <button className="primary" onClick={handleApplyImport}>Replace save and reload</button></>}
            <p role="status">{saveNotice}</p>
            {__PLATFORM__ === 'standalone' && <PWAInstallButton/>}
            {confirmReset ? <div className="pair">
              <button className="glass" onClick={() => setConfirmReset(false)}>Cancel</button>
              <button className="glass text-red-200" onClick={onResetProgress}>Erase local progress</button>
            </div> : <button className="learn" onClick={() => setConfirmReset(true)}>Reset progress…</button>}
          </>}
        </section>
      </div>
    </div>
  </div>;
}
