import { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { Check, LogOut, UserCircle2, X } from 'lucide-react';
import googleLogo from '../firebase/g-logo.png';
import './profile.css';
import {
  claimUsernameAndSyncProfile,
  CloudPlayerProfile,
  isUsernameAvailable,
  signInPlayerWithGoogle,
  signOutPlayer,
  validateUsernameFormat,
} from '../firebase/players';
import { HudSnapshot } from '../game/types';

interface AccountModalProps {
  snap: HudSnapshot;
  profileName: string;
  user: FirebaseUser | null;
  onProfileSynced: (profile: CloudPlayerProfile) => void;
  onClose: () => void;
}

export function AccountModal({ snap, user, profileName, onProfileSynced, onClose }: AccountModalProps) {
  const [inputName, setInputName] = useState(profileName);
  useEffect(()=>{setInputName(profileName)},[profileName,user?.uid]);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusKind, setStatusKind] = useState<'idle' | 'ok' | 'err' | 'info'>('idle');
  const [busy, setBusy] = useState(false);

  const checkFormat = validateUsernameFormat(inputName);

  const handleSignIn = async () => {
    setBusy(true);
    setStatusKind('info');
    setStatusMsg('Opening Google Sign-In...');
    try {
      await signInPlayerWithGoogle();
      setStatusKind('ok');
      setStatusMsg('Signed in with Google.');
    } catch {
      setStatusKind('err');
      setStatusMsg('Sign-in cancelled or blocked.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutPlayer();
      setStatusKind('info');
      setStatusMsg('Signed out. You can keep playing here.');
    } catch {
      setStatusKind('err');
      setStatusMsg('Sign-out failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckAvailability = async () => {
    if (!checkFormat.ok) {
      setStatusKind('err');
      setStatusMsg(checkFormat.reason);
      return;
    }
    setBusy(true);
    setStatusKind('info');
    setStatusMsg('Checking availability...');
    try {
      const free = await isUsernameAvailable(checkFormat.clean, user?.uid);
      if (free) {
        setStatusKind('ok');
        setStatusMsg(`"${checkFormat.clean}" is available!`);
      } else {
        setStatusKind('err');
        setStatusMsg(`"${checkFormat.clean}" is already taken.`);
      }
    } catch {
      setStatusKind('err');
      setStatusMsg('Could not check right now. Sign in or retry when online.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setStatusKind('err');
      setStatusMsg('Please sign in with Google first.');
      return;
    }
    if (!checkFormat.ok) {
      setStatusKind('err');
      setStatusMsg(checkFormat.reason);
      return;
    }
    setBusy(true);
    setStatusKind('info');
    setStatusMsg('Saving your profile…');
    try {
      const res = await claimUsernameAndSyncProfile(checkFormat.clean, {
        cash: snap.cash,
        lifetimeCash: snap.lifetimeCash,
        rebirths: snap.rebirths,
        level: snap.level,
        xp: snap.xp,
        stormLevel: snap.stormLevel,
        bestScore: snap.bestScore,
        totalSnowCleared: snap.totalSnowCleared,
      });
      if (res.ok && res.profile) {
        onProfileSynced(res.profile);
        setInputName(res.profile.username);
        setStatusKind('ok');
        setStatusMsg(`Saved as @${res.profile.username} & synced to global leaderboard!`);
      } else {
        setStatusKind('err');
        setStatusMsg(res.error || 'Could not claim username.');
      }
    } catch {
      setStatusKind('err');
      setStatusMsg('Sync failed. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return <div role="dialog" aria-modal="true" aria-labelledby="profile-title" className="shade">
    <section className="driver-card account-card">
      <header><UserCircle2/><h2 id="profile-title">Driver profile</h2>
        <button aria-label="Close profile" onClick={onClose}><X/></button>
      </header>
      <div className="profile-scroll">
        <div className="career-strip">
          <span>Level<b>{snap.level}</b></span>
          <span>Rebirths<b>{snap.rebirths}</b></span>
          <span>Rush best<b>{snap.rushBest.toLocaleString()}</b></span>
        </div>
        {!user ? <>
          <p>Choose a public driver name and join the leaderboard. Your trucks and kits stay on this device.</p>
          <button disabled={busy} className="google-entry" onClick={handleSignIn}>
            <img alt="" src={googleLogo} width="20" height="20"/>Sign in with Google
          </button>
          <button className="text-action" onClick={onClose}>Continue as guest</button>
        </> : <>
          <form onSubmit={handleClaimAndSync}>
            <label htmlFor="driver-name">Public driver name</label>
            <div className="driver-field">
              <input autoComplete="off" spellCheck={false} autoCapitalize="none" id="driver-name" maxLength={16}
                value={inputName} disabled={busy} aria-describedby="name-help" aria-invalid={!!inputName&&!checkFormat.ok}
                onChange={e=>{setInputName(e.target.value);setStatusMsg('');setStatusKind('idle')}}/>
              <button type="button" disabled={busy||!checkFormat.ok} onClick={handleCheckAvailability}>Check</button>
            </div>
            <p id="name-help">3–16 letters, numbers or underscores. Your name and stats will be public.</p>
            <button className="primary" disabled={busy||!checkFormat.ok} type="submit"><Check size={18}/>Save profile</button>
          </form>
          <button className="text-action" disabled={busy} onClick={handleSignOut}><LogOut size={16}/>Sign out</button>
        </>}
        <div className={'profile-status '+statusKind} role="status">{statusMsg}</div>
      </div>
    </section>
  </div>;
}
