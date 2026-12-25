export const USERNAME_MIN = 3;
export const USERNAME_MAX = 16;

export function validateUsernameFormat(raw:string) {
  const clean=raw.trim();
  let reason='';
  if (clean.length<USERNAME_MIN) reason='Enter at least 3 characters.';
  else if (clean.length>USERNAME_MAX) reason='Use 16 characters or fewer.';
  else if (!/^[A-Za-z0-9_]+$/.test(clean)) reason='Use letters, numbers and underscores only.';
  else if (/^__.*__$/.test(clean)) reason='This name is reserved. Try another.';
  return {ok:!reason, clean, lower:clean.toLowerCase(), reason};
}

export function nameError(error:unknown) {
  const code=(error as {code?:string})?.code;
  switch(code) {
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
    case 'permission-denied':
      return 'Username sign-in is unavailable. You can keep playing as a guest.';
    case 'auth/too-many-requests':
    case 'resource-exhausted':
      return 'Too many attempts. Wait a minute and try again.';
    case 'auth/web-storage-unsupported':
      return 'Allow site storage to remember your username.';
    case 'unavailable':
    case 'auth/network-request-failed':
    case 'deadline-exceeded':
      return 'Couldn’t connect. Check your connection and try again.';
    case 'aborted':
      return 'Another player is saving. Try again.';
    default:
      return 'Couldn’t save your username. Please try again.';
  }
}
