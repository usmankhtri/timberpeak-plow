import { RushResults } from './components/RushResults';
import { MenuBanner } from './components/MenuBanner';
import { useEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { SnowplowGameEngine } from './game/engine';
import { createDefaultSettings, createDefaultUpgrades, getRebirthCost } from './game/rules';
import { createInitialQuests, getWeeklySeasonInfo } from './game/missions';
import { detectInitialInputDevice } from './game/device';
import { HudSnapshot } from './game/types';
import { TitleOverlay } from './components/TitleOverlay';
import { HudOverlay } from './components/HudOverlay';
import { SellModal } from './components/SellModal';
import { UpgradesModal } from './components/UpgradesModal';
import { FleetShopModal } from './components/FleetShopModal';
import { RebirthModal } from './components/RebirthModal';
import { PauseModal, SummaryModal } from './components/StatusModal';
import { LoadingScreen } from './components/LoadingScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SettingsModal } from './components/SettingsModal';
import { ContractsModal } from './components/ContractsModal';
import { ValleyMapModal } from './components/ValleyMapModal';
import { OfflineIndicator } from './components/PWAInstallButton';

const INITIAL_SNAPSHOT: HudSnapshot = {
  phase: 'title', hauls: 0, haulBonus: 145, payoutVisible: false, guideDone: false, lastPayout: 0, driveSeconds: 0, hopperQuote: 0, siloQuote: 0, lesson: null, run: null, rushBest: 0,
  cash: 0,
  lifetimeCash: 0,
  totalSnowCleared: 0,
  rebirths: 0,
  rebirthMult: 1,
  rebirthCost: getRebirthCost(0),
  canRebirth: false,
  shiftCash: 0,
  bestScore: 0,
  stormLevel: 1,
  level: 1,
  xp: 0,
  xpForNext: 220,
  rankTitle: 'Snow Rookie',
  districtName: 'Village Square',
  clearedPct: 0,
  timeRemaining: 180,
  shiftDuration: 180,
  speedKmh: 0,
  isDrifting: false,
  isBoosting: false,
  boostPct: 70,
  bladeMode: 'right',
  bladeHeight: 'down',
  snowDepthPct: 90,
  snowLoad: 0,
  hopperCapacity: 45,
  autoCashRate: 0,
  pendingSaleBonus: 0,
  siloStored: 0,
  siloCapacity: 200,
  marketPrice: 0.22,
  marketLabel: 'Steady',
  marketTrend: 'flat',
  comboMultiplier: 1,
  comboPool: 0,
  comboTimerRatio: 0,
  comboHeat: 0,
  zonePrompt: 'none',
  goldenRemaining: 16,
  upgrades: createDefaultUpgrades(),
  muted: false,
  mood: 'golden',
  weatherKind: 'light_snow',
  weatherLabel: 'Steady Snowfall',
  weatherGripPct: 88,
  weatherVisibilityPct: 86,
  weatherCashMult: 1,
  cameraMode: 'iso',
  graphicsPreset: 'auto',
  resolvedTier: 'balanced',
  settings: createDefaultSettings(),
  username: '',
  summary: null,
  toastText: '',
  toastKey: 0,
  previousPhaseBeforeModal: 'playing',
  webglError: false,
  loadingProgress: 0,
  loadingLabel: 'Booting Timberpeak Valley...',
  freeRoam: false,
  playerX: 0,
  playerZ: 14.5,
  playerHeading: Math.PI / 2,
  goldenCoords: [],
  radioPlaying: true,
  radioStationIndex: 0,
  radioFreq: '94.7',
  radioStationName: 'Hearthside Lofi',
  radioStationMood: 'Warm Vinyl',
  radioAccent: '#f5b027',
  radioTrackTitle: 'Snow on Cedar Eaves',
  radioVolume: 0.55,
  radioPopupVisible: false,
  radioPopupKey: 0,
  unlockedRigs: ['pickup'],
  fittedKits: [],
  activeRig: 'pickup',
  quests: createInitialQuests(),
  badges: [],
  offlineEarned: 0,
  offlineMinutes: 0,
  wipersOn: false,
  seasonId: getWeeklySeasonInfo().seasonId,
  seasonLabel: getWeeklySeasonInfo().label,
  seasonTimeLeft: getWeeklySeasonInfo().timeLeftLabel,
  activeContractId: 'village_rush',
  activeContractName: 'Village Square Rush',
  contractTargetPct: 80,
  contractCashMult: 1,
  completedContracts: [],
  melterUnlocked: false,
  floatingPopups: [],
  activeOrderName: 'Bakery Front',
  activeOrderDistrict: 'Village Square',
  activeOrderX: -11.4,
  activeOrderZ: -7.4,
  activeOrderTip: 10,
  activeOrderDistM: 25,
  ordersCompleted: 0,
  waypoint: null,
  stormSeconds: 0,
  stormEventActive: false,
  stormEventName: '',
  stormEventPct: 0,
  stormEventReward: 0,
  stormEventDistM: 0,
  stormEventX: 0,
  stormEventZ: 0,
  stormEventRadius: 0,
  inputDevice: detectInitialInputDevice(),
  audioCaption: '',
};

function GameShell() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SnowplowGameEngine | null>(null);
  const usernameRef = useRef('');
  const [snap, setSnap] = useState<HudSnapshot>(INITIAL_SNAPSHOT);
  const [profileName,setProfileName]=useState('');
  const [user, setUser] = useState<FirebaseUser | null>(null);

  type Cloud = typeof import('./firebase/standalone');
  const [cloud, setCloud] = useState<Cloud>();
  const cloudRef = useRef<Cloud | undefined>(undefined);

  // Only the standalone build imports account services and UI.
  useEffect(() => {
    if (__PLATFORM__ !== 'standalone') return;
    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    void import('./firebase/standalone').then(api => {
      if (disposed) return;
      cloudRef.current = api;
      setCloud(api);
      unsubscribe = api.onAuthStateChanged(api.auth, async fbUser => {
        setUser(fbUser);
        usernameRef.current = '';
        setProfileName('');
        if (!fbUser || api.guestMode()) return;
        const profile = await api.loadPlayerProfile(fbUser.uid).catch(() => null);
        if (!disposed && profile && !api.guestMode() && !usernameRef.current && api.auth.currentUser?.uid === fbUser.uid) {
          usernameRef.current = profile.username;
          setProfileName(profile.username);
          engineRef.current?.applyCloudProgress(profile);
        }
      });
    }).catch(() => { /* Offline or blocked authentication. Keep local play available. */ });
    return () => {
      disposed = true;
      unsubscribe?.();
    };
  }, []);

  // Boot 3D game engine
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = __PLATFORM__ === 'standalone' && params.get('autostart') === '1';
    const launchRush = __PLATFORM__ === 'standalone' && params.get('mode') === 'rush';

    const engine = new SnowplowGameEngine(
      mount,
      (nextSnap) => {
        setSnap(nextSnap);
      },
      autostart,
      (payload) => {
        const activeName = usernameRef.current;
        const api = cloudRef.current;
        if (activeName && api?.auth.currentUser) {
          void api.pushCloudProgress(activeName, payload).catch(() => {
            // Non-fatal offline sync failure
          });
        }
      },
    );
    engineRef.current = engine;
    if (launchRush && !autostart) engine.startShift(true, true, 'rush');

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const lastPhase = useRef(snap.phase);
  // Each phase owns its controls. Keep keyboard and switch navigation within
  // the current dialog, even when its contents change between tabs.
  useEffect(() => {
    const previous=lastPhase.current;
    lastPhase.current=snap.phase;
    if(snap.phase==='title' && (previous==='account'||previous==='leaderboard')) {
      document.querySelector<HTMLElement>(previous==='account'?'[data-account]':'[data-board]')?.focus({preventScroll:true});
    }
    const dialog = document.querySelector<HTMLElement>('.game-shell [role=dialog]');
    if (!dialog) return;
    dialog.tabIndex = -1;
    const primary = dialog.querySelector<HTMLElement>('[data-lesson-action]:enabled');
    (primary ?? dialog).focus({preventScroll:true});
    function trap(event: KeyboardEvent) {
      if (!dialog || event.key !== 'Tab') return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>('button:enabled,a[href],input:enabled,textarea:enabled,select:enabled'))
        .filter(item => item.tabIndex >= 0 && item.getClientRects().length);
      const first = items[0], last = items.at(-1);
      const current = document.activeElement;
      if (!first || !last) return;
      if (current === dialog || !dialog.contains(current) ||
          current === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    document.addEventListener('keydown',trap);
    return () => document.removeEventListener('keydown',trap);
  }, [snap.phase, snap.lesson, snap.webglError]);

  const isLoading = !snap.webglError && snap.loadingProgress < 100;
  const showHud = !snap.webglError && !isLoading && snap.phase === 'playing';

  const a11yClasses = [
    snap.settings.reducedMotion ? 'quiet-motion' : '',
    snap.settings.highContrast ? 'a11y-high-contrast' : '',
    snap.settings.colorblindMode ? 'a11y-colorblind' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <main className={`game-shell relative overflow-hidden bg-[#16202a] ${a11yClasses}`}>
      {/* Screen-reader live region for key game events & audio cues */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {snap.phase === 'paused'
          ? 'Game paused'
          : snap.run && snap.phase==='playing'
          ? !snap.run.seconds ? 'Collect five crystals in a chain for triple points. The timer starts when you drive.'
            : snap.run.fever ? 'Triple points and unlimited boost' : snap.run.remaining<=5 ? 'Five seconds left' : 'Collect crystals'
          : snap.audioCaption || snap.toastText || (snap.stormEventActive ? `Storm Surge at ${snap.stormEventName}` : '')}
      </div>

      {/* Isolated WebGL canvas mount container */}
      <div
        ref={mountRef}
        data-testid="game-canvas-mount"
        className="fixed inset-0 w-full h-full"
      />

      {isLoading && (
        <LoadingScreen progress={snap.loadingProgress} label={snap.loadingLabel} />
      )}

      {snap.webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f2a36] p-6 text-center text-[#fdf8f0]">
          <div className="max-w-sm space-y-3 rounded-2xl border-2 border-[#f5b027]/40 p-6 bg-[#16202a] shadow-2xl">
            <h1 className="text-2xl font-extrabold">3D Graphics Unavailable</h1>
            <p className="text-sm text-[#adc2d6]">
              Timberpeak Plow needs WebGL to render the snowy mountain valley. Please reload or enable hardware acceleration in your browser.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 px-5 py-2.5 rounded-xl bg-[#b8372b] hover:bg-[#a02c22] text-sm font-bold cursor-pointer"
            >
              Reload Simulator
            </button>
          </div>
        </div>
      )}

      {!snap.webglError && !isLoading && snap.phase === 'title' && (
        <TitleOverlay
          accountsEnabled={!!cloud}
          cash={snap.cash}
          level={snap.level}
          rebirths={snap.rebirths}
          rankTitle={snap.rankTitle}
          username={profileName}
          inputDevice={snap.inputDevice}
          tvSafeMargin={snap.settings.tvSafeMargin}
          onStart={() => engineRef.current?.startShift(true)}
          guideDone={snap.guideDone}
          best={snap.rushBest}
          onGuide={() => engineRef.current?.startShift(true, false, 'lesson')}
          onRun={() => engineRef.current?.startShift(true, false, 'rush')}
          onTimed={() => engineRef.current?.startShift(false)}
          onOpenLeaderboard={() => engineRef.current?.openLeaderboard()}
          onOpenSettings={() => engineRef.current?.openSettings()}
          onOpenAccount={() => engineRef.current?.openAccount()}
        />
      )}

      {showHud && (
        <HudOverlay snap={snap} game={engineRef.current!}/>
      )}

      {!snap.webglError && snap.phase === 'paused' && (
        <PauseModal snap={snap} game={engineRef.current!}/>
      )}

      {!snap.webglError && snap.phase === 'sell' && (
        <SellModal snap={snap} game={engineRef.current!}/>
      )}

      {!snap.webglError && snap.phase === 'upgrades' && (
        <UpgradesModal snap={snap} game={engineRef.current!}/>
      )}

      {!snap.webglError && snap.phase === 'shop' && (
        <FleetShopModal snap={snap} game={engineRef.current!}/>
      )}

      {!snap.webglError && snap.phase === 'rebirth' && (
        <RebirthModal snap={snap} game={engineRef.current!}/>
      )}

      {!snap.webglError && snap.phase === 'summary' && snap.run &&
        <RushResults run={snap.run} game={engineRef.current!}/>}
      {!snap.webglError && snap.phase === 'summary' && snap.summary && (
        <SummaryModal
          target={snap.contractTargetPct}
          summary={{...snap.summary,totalCash:snap.cash}}
          onNext={() => engineRef.current?.nextStorm()}
          onTitle={() => engineRef.current?.returnToTitle()}
          onRetry={() => engineRef.current?.startShift(false)}
          onOpenShop={() => engineRef.current?.openUpgrades()}
        />
      )}

      {!snap.webglError && snap.phase === 'settings' && (
        <SettingsModal
          onToggleMute={() => engineRef.current?.toggleMute()}
          getBackup={() => engineRef.current!.getBackup()}
          snap={snap}
          onUpdateSettings={(partial) => engineRef.current?.updateSettings(partial)}
          onSetRadioVolume={(v) => engineRef.current?.setRadioVolume(v)}
          onResetProgress={() => engineRef.current?.resetAllProgress()}
          onClose={() => engineRef.current?.closeOverlayModal()}
        />
      )}

      {cloud && !snap.webglError && snap.phase === 'leaderboard' && (
        <cloud.LeaderboardModal
          currentUid={profileName ? user?.uid ?? null : null}
          currentUsername={profileName}
          snap={snap}
          onOpenAccount={() => engineRef.current?.openAccount()}
          onClose={() => engineRef.current?.closeOverlayModal()}
        />
      )}

      {cloud && !snap.webglError && snap.phase === 'account' && (
        <cloud.AccountModal
          profileName={profileName}
          snap={snap}
          onGuest={()=>{
            cloud.setGuestMode(true);
            usernameRef.current='';
            setProfileName('');
            engineRef.current?.setUsername('');
            engineRef.current?.closeOverlayModal();
          }}
          onProfileSynced={(profile) => {
            if (cloud.auth.currentUser?.uid !== profile.ownerId) return;
            usernameRef.current = profile.username;
            setProfileName(profile.username);
            engineRef.current?.applyCloudProgress(profile);
          }}
          onClose={() => engineRef.current?.closeOverlayModal()}
        />
      )}

      {!snap.webglError && snap.phase === 'contracts' && (
        <ContractsModal
          activeContractId={snap.activeContractId}
          completedContracts={snap.completedContracts}
          level={snap.level}
          lifetimeCash={snap.lifetimeCash}
          onSelectContract={(id) => engineRef.current?.startContract(id)}
          onClose={() => engineRef.current?.closeOverlayModal()}
        />
      )}

      {!snap.webglError && snap.phase === 'map' && (
        <ValleyMapModal
          run={snap.run}
          clearedRoads={() => engineRef.current!.clearedRoads()}
          playerX={snap.playerX}
          playerZ={snap.playerZ}
          playerHeading={snap.playerHeading}
          districtName={snap.districtName}
          goldenCoords={snap.goldenCoords}
          jobId={!snap.freeRoam ? snap.activeContractId : undefined}
          fromPause={snap.previousPhaseBeforeModal==='paused'}
          activeOrderName={snap.freeRoam ? snap.activeOrderName : ''}
          activeOrderX={snap.activeOrderX}
          activeOrderZ={snap.activeOrderZ}
          activeOrderTip={snap.activeOrderTip}
          activeOrderDistM={snap.activeOrderDistM}
          waypoint={snap.waypoint}
          stormEventActive={snap.stormEventActive}
          stormEventName={snap.stormEventName}
          stormEventX={snap.stormEventX}
          stormEventZ={snap.stormEventZ}
          stormEventRadius={snap.stormEventRadius}
          onSetWaypoint={(x, z) => engineRef.current?.setWaypoint(x, z)}
          onClearWaypoint={() => engineRef.current?.clearWaypoint()}
          onClose={() => engineRef.current?.closeOverlayModal()}
        />
      )}

      {!snap.webglError && !snap.lesson && (
        (__PLATFORM__ === 'crazygames-full' && snap.phase === 'paused' && snap.driveSeconds >= 45) ||
        (__PLATFORM__ === 'standalone' && !!import.meta.env.VITE_GAM_UNIT && !snap.run && snap.phase === 'summary')
      ) && <MenuBanner/>}
      {__PLATFORM__ === 'standalone' && snap.phase === 'title' && <OfflineIndicator />}
    </main>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GameShell />
    </ErrorBoundary>
  );
}
