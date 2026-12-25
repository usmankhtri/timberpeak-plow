import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// The local review mode has its own project, browser session and default
// database. Production and normal development keep the provisioned database.
const local = import.meta.env.DEV && import.meta.env.MODE === 'profiles';
const app = initializeApp(local ? {
  projectId:'demo-timberpeak', apiKey:'demo-timberpeak', appId:'demo-timberpeak',
} : firebaseConfig);
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
});
export const db=local ? getFirestore(app) : getFirestore(app,firebaseConfig.firestoreDatabaseId);
if (local) {
  connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
  connectFirestoreEmulator(db,'127.0.0.1',8080);
}
