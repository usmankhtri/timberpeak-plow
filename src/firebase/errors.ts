export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(
  _error: unknown,
  operationType: OperationType,
): never {
  // Callers present a generic retry message. Never serialize provider or account data.
  throw new Error(`Firestore ${operationType} failed`);
}
