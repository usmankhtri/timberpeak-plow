import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  writeBatch,
  where,
} from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { auth, db } from './config';
import { nameError, validateUsernameFormat } from './username';
import { handleFirestoreError, OperationType } from './errors';

export interface CloudPlayerProfile {
  ownerId: string;
  username: string;
  usernameLower: string;
  cash: number;
  lifetimeCash: number;
  rebirths: number;
  level: number;
  xp: number;
  stormLevel: number;
  bestScore: number;
  totalSnowCleared: number;
}

export interface LeaderboardRow {
  uid: string;
  username: string;
  rebirths: number;
  level: number;
  bestScore: number;
  lifetimeCash: number;
  totalSnowCleared: number;
}

function clampNum(v: number, maxVal: number): number {
  if (!Number.isFinite(v) || v < 0) return 0;
  return Math.min(maxVal, Math.floor(v));
}

// Switching to guest mode pauses uploads without destroying the only
// credential for a username-only account.
const guestKey='timberpeak.guest.'+auth.app.options.projectId;
export function guestMode() {
  try {return localStorage.getItem(guestKey)==='1'} catch {return false}
}
export function setGuestMode(guest:boolean) {
  try {
    if(guest) localStorage.setItem(guestKey,'1');
    else localStorage.removeItem(guestKey);
  } catch { /* The current page can still play locally. */ }
}

export async function loadPlayerProfile(uid: string): Promise<CloudPlayerProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data.ownerId !== uid || typeof data.username !== 'string' || !validateUsernameFormat(data.username).ok) return null;
    return {
      ownerId: uid, username: data.username, usernameLower: data.username.toLowerCase(),
      cash: clampNum(data.cash, 1e11), lifetimeCash: clampNum(data.lifetimeCash, 1e12),
      rebirths: clampNum(data.rebirths, 1e4), level: Math.max(1, clampNum(data.level, 1e4)),
      xp: clampNum(data.xp, 1e8), stormLevel: Math.max(1, clampNum(data.stormLevel, 1e4)),
      bestScore: clampNum(data.bestScore, 1e11), totalSnowCleared: clampNum(data.totalSnowCleared, 1e9),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET);
  }
}

export interface SyncProgressInput {
  cash: number;
  lifetimeCash: number;
  rebirths: number;
  level: number;
  xp: number;
  stormLevel: number;
  bestScore: number;
  totalSnowCleared: number;
}

export async function claimUsernameAndSyncProfile(
  rawUsername: string,
  progress: SyncProgressInput,
  previousName = '',
): Promise<{ ok:boolean; error?:string; profile?:CloudPlayerProfile }> {
  const check=validateUsernameFormat(rawUsername);
  if(!check.ok) return {ok:false,error:check.reason};
  let uid:string;
  try {
    await auth.authStateReady();
    const user=auth.currentUser ?? (await signInAnonymously(auth)).user;
    uid=user.uid;
  } catch(error) {
    return {ok:false,error:nameError(error)};
  }
  const safeCash = clampNum(progress.cash, 100000000000);
  const safeLife = clampNum(progress.lifetimeCash, 1000000000000);
  const safeReb = clampNum(progress.rebirths, 10000);
  const safeLvl = Math.max(1, clampNum(progress.level, 10000));
  const safeXp = clampNum(progress.xp, 100000000);
  const safeStorm = Math.max(1, clampNum(progress.stormLevel, 10000));
  const safeBest = clampNum(progress.bestScore, 100000000000);
  const safeSnow = clampNum(progress.totalSnowCleared, 1000000000);

  try {
    let savedProfile: CloudPlayerProfile | undefined;

    await runTransaction(db, async (tx) => {
      const claimRef = doc(db, 'usernames', check.lower);
      const playerRef = doc(db, 'players', uid);
      const boardRef = doc(db, 'leaderboard', uid);

      const [claimSnap, playerSnap] = await Promise.all([
        tx.get(claimRef),
        tx.get(playerRef),
      ]);

      if (claimSnap.exists() && claimSnap.data()?.uid !== uid) {
        throw new Error('USERNAME_TAKEN');
      }

      const prevLower = playerSnap.exists() ? (playerSnap.data()?.usernameLower as string | undefined) : undefined;
      // Opening a second tab or retrying a stale dialog must never silently
      // release a different active name. Only an explicit edit can rename it.
      if (prevLower && prevLower !== check.lower && previousName.toLowerCase() !== prevLower) {
        throw new Error('PROFILE_CHANGED');
      }
      if (prevLower && prevLower !== check.lower) {
        tx.delete(doc(db, 'usernames', prevLower));
      }

      if (!claimSnap.exists()) {
        tx.set(claimRef, {
          uid,
          username: check.clean,
          usernameLower: check.lower,
          createdAt: serverTimestamp(),
        });
      }

      const mergedCash = Math.max(safeCash, 0);
      const mergedLife = Math.max(safeLife, Number(playerSnap.data()?.lifetimeCash ?? 0));
      const mergedReb = Math.max(safeReb, Number(playerSnap.data()?.rebirths ?? 0));
      const mergedLvl = Math.max(safeLvl, Number(playerSnap.data()?.level ?? 1));
      const mergedBest = Math.max(safeBest, Number(playerSnap.data()?.bestScore ?? 0));
      const mergedSnow = Math.max(safeSnow, Number(playerSnap.data()?.totalSnowCleared ?? 0));

      const playerPayload = {
        ownerId: uid,
        username: check.clean,
        usernameLower: check.lower,
        cash: mergedCash,
        lifetimeCash: mergedLife,
        rebirths: mergedReb,
        level: mergedLvl,
        xp: safeXp,
        stormLevel: Math.max(safeStorm, Number(playerSnap.data()?.stormLevel ?? 1)),
        bestScore: mergedBest,
        totalSnowCleared: mergedSnow,
        updatedAt: serverTimestamp(),
      };

      if (playerSnap.exists()) {
        tx.update(playerRef, {
          username: playerPayload.username,
          usernameLower: playerPayload.usernameLower,
          cash: playerPayload.cash,
          lifetimeCash: playerPayload.lifetimeCash,
          rebirths: playerPayload.rebirths,
          level: playerPayload.level,
          xp: playerPayload.xp,
          stormLevel: playerPayload.stormLevel,
          bestScore: playerPayload.bestScore,
          totalSnowCleared: playerPayload.totalSnowCleared,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(playerRef, {
          ...playerPayload,
          createdAt: serverTimestamp(),
        });
      }

      const boardPayload = {
        ownerId: uid,
        username: check.clean,
        usernameLower: check.lower,
        rebirths: mergedReb,
        level: mergedLvl,
        bestScore: mergedBest,
        lifetimeCash: mergedLife,
        totalSnowCleared: mergedSnow,
        isPublic: true,
        updatedAt: serverTimestamp(),
      };

      // A missing board row cannot satisfy the public-read rule. Upsert it without a read.
      tx.set(boardRef, boardPayload, { merge: true });

      savedProfile = {
        ownerId: uid,
        username: check.clean,
        usernameLower: check.lower,
        cash: mergedCash,
        lifetimeCash: mergedLife,
        rebirths: mergedReb,
        level: mergedLvl,
        xp: safeXp,
        stormLevel: playerPayload.stormLevel,
        bestScore: mergedBest,
        totalSnowCleared: mergedSnow,
      };
    });

    if(auth.currentUser?.uid!==uid) return {ok:false,error:'Session changed. Reopen your profile.'};
    setGuestMode(false);
    return { ok: true, profile: savedProfile };
  } catch (error) {
    const taken = { ok: false, error: 'That username is already taken. Try another!' };
    if (error instanceof Error && error.message === 'USERNAME_TAKEN') return taken;
    // Concurrent creates can fail the uniqueness rule before Firestore retries.
    // Only report a duplicate when the server confirms a different owner.
    const code = (error as {code?: string})?.code;
    if (code && ['permission-denied', 'aborted', 'already-exists'].includes(code)) {
      const claim = await getDocFromServer(doc(db, 'usernames', check.lower)).catch(() => null);
      if (claim?.exists() && claim.data().uid !== uid) return taken;
    }
    if(error instanceof Error && error.message==='PROFILE_CHANGED') {
      return {ok:false,error:'This browser already has a driver. Enter that username to return.'};
    }
    return {ok:false,error:nameError(error)};
  }
}

export async function pushCloudProgress(
  username: string,
  progress: SyncProgressInput,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || guestMode()) return;
  const check = validateUsernameFormat(username);
  if (!check.ok) return;

  const uid = user.uid;
  const safe = {
    username: check.clean,
    usernameLower: check.lower,
    cash: clampNum(progress.cash, 100000000000),
    lifetimeCash: clampNum(progress.lifetimeCash, 1000000000000),
    rebirths: clampNum(progress.rebirths, 10000),
    level: Math.max(1, clampNum(progress.level, 10000)),
    xp: clampNum(progress.xp, 100000000),
    stormLevel: Math.max(1, clampNum(progress.stormLevel, 10000)),
    bestScore: clampNum(progress.bestScore, 100000000000),
    totalSnowCleared: clampNum(progress.totalSnowCleared, 1000000000),
  };

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'players', uid), { ...safe, updatedAt: serverTimestamp() });
    batch.set(doc(db, 'leaderboard', uid), {
      ownerId: uid, isPublic: true,
      username: safe.username, usernameLower: safe.usernameLower,
      rebirths: safe.rebirths, level: safe.level, bestScore: safe.bestScore,
      lifetimeCash: safe.lifetimeCash, totalSnowCleared: safe.totalSnowCleared,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    await batch.commit();
  } catch (error) {
    // Non-fatal during gameplay if user hasn't claimed username yet or is offline
    if (error instanceof Error && error.message.toLowerCase().includes('not-found')) return;
    handleFirestoreError(error, OperationType.UPDATE);
  }
}

export type LeaderboardSort = 'lifetimeCash' | 'rebirths' | 'bestScore' | 'totalSnowCleared';

export async function fetchLeaderboard(sortBy: LeaderboardSort = 'lifetimeCash') {
  try {
    const board = collection(db, 'leaderboard');
    const visible = where('isPublic','==',true);
    let sample = false;
    // Apply ordering before the limit. Show an explicitly labeled sample
    // if the host hasn't finished provisioning the composite indexes.
    const snap = await getDocs(query(board,visible,orderBy(sortBy,'desc'),limit(25))).catch(error=>{
      if(error?.code !== 'failed-precondition') throw error;
      sample = true;
      return getDocs(query(board,visible,limit(50)));
    });
    const rows: LeaderboardRow[] = [];
    snap.forEach((d) => {
      const data = d.data();
      rows.push({
        uid: d.id,
        username: String(data.username || 'Driver'),
        rebirths: Number(data.rebirths || 0),
        level: Number(data.level || 1),
        bestScore: Number(data.bestScore || 0),
        lifetimeCash: Number(data.lifetimeCash || 0),
        totalSnowCleared: Number(data.totalSnowCleared || 0),
      });
    });
    rows.sort((a, b) => {
      const primary = b[sortBy] - a[sortBy];
      if (primary !== 0) return primary;
      if (b.rebirths !== a.rebirths) return b.rebirths - a.rebirths;
      return b.lifetimeCash - a.lifetimeCash;
    });
    return { rows:rows.slice(0,25), sample, cached:snap.metadata.fromCache };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST);
  }
}
