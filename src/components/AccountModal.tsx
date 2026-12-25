import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, AtSign, Check, UserCircle2, X } from 'lucide-react';
import './profile.css';
import { claimUsernameAndSyncProfile, type CloudPlayerProfile } from '../firebase/players';
import { validateUsernameFormat, USERNAME_MAX, nameError } from '../firebase/username';
import type { HudSnapshot } from '../game/types';

interface AccountModalProps {
  snap: HudSnapshot;
  profileName: string;
  onProfileSynced: (profile: CloudPlayerProfile) => void;
  onGuest: () => void;
  onClose: () => void;
}

export function AccountModal({snap,profileName,onProfileSynced,onGuest,onClose}:AccountModalProps) {
  const [name,setName]=useState(profileName);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [slow,setSlow]=useState(false);
  const [saved,setSaved]=useState(false);
  const field=useRef<HTMLInputElement>(null);
  const submitting=useRef(false);
  const check=validateUsernameFormat(name);
  const problem=error || (name && !check.ok ? check.reason : '');
  const same=!!profileName && profileName===check.clean;
  const rename=!!profileName && profileName.toLowerCase()!==check.lower;
  useEffect(()=>{
    if(profileName) setName(profileName);
  },[profileName]);
  useEffect(()=>{
    if(!busy) return;
    const timer=setTimeout(()=>setSlow(true),7000);
    return ()=>clearTimeout(timer);
  },[busy]);

  async function submit(event:FormEvent) {
    event.preventDefault();
    if(submitting.current) return;
    if(same) return onClose();
    if(!check.ok || !navigator.onLine) {
      setError(!check.ok ? check.reason : 'You’re offline. Reconnect or play as a guest.');
      field.current?.focus();
      return;
    }
    submitting.current=true;
    setBusy(true);
    setSlow(false);
    setError('');
    try {
      const result=await claimUsernameAndSyncProfile(check.clean,snap,profileName);
      if(result.ok && result.profile) {
        onProfileSynced(result.profile);
        setName(result.profile.username);
        setSaved(true);
      } else {
        setError(result.error || 'Couldn’t save your username. Try again.');
        field.current?.select();
      }
    } catch(err) {
      setError(nameError(err));
    } finally {
      submitting.current=false;
      setBusy(false);
    }
  }

  return <div role="dialog" aria-modal="true" aria-labelledby="profile-title" className="shade">
    <section className="driver-card account-card">
      <header><UserCircle2/><h2 id="profile-title">{profileName?'Driver profile':'Sign in'}</h2>
        <button aria-label="Close profile" onClick={onClose}><X/></button>
      </header>
      <form className="profile-scroll" onSubmit={submit} noValidate>
        <label htmlFor="driver-name">Username</label>
        <div className={'driver-field'+(problem?' invalid':'')}>
          <AtSign aria-hidden size={19}/>
          <input ref={field} id="driver-name" name="username" placeholder="Your driver name"
            autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            required maxLength={64} enterKeyHint="go" value={name} readOnly={busy}
            aria-describedby="name-help name-status" aria-invalid={!!problem}
            onChange={e=>{setName(e.target.value);setError('');setSaved(false)}}/>
          <span aria-hidden>{check.clean.length}/{USERNAME_MAX}</span>
        </div>
        <div id="name-status" role="status" className={'profile-status '+(problem?'err':saved?'ok':'')}>
          {problem || (busy ? slow ? 'Still connecting. You can close this window.' : 'Saving your username…'
            : saved ? 'Username saved. Welcome, '+profileName+'!'
            : '3–16 letters, numbers or underscores.')}
        </div>
        <p id="name-help">{rename && check.ok ? 'Saving releases your old username for other players.'
          : 'Your name and scores are public. This browser remembers you.'}</p>
        <button className="primary" disabled={busy} type="submit">
          {busy?'Saving…': same ? <>Done<Check size={19}/></> : <>{profileName?'Save changes':'Sign in'}<ArrowRight size={18}/></>}
        </button>
        <button type="button" className="text-action" disabled={busy} onClick={profileName?onGuest:onClose}>
          {profileName?'Switch to guest':'Continue as guest'}
        </button>
      </form>
    </section>
  </div>;
}
