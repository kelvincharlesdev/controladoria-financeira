export interface PersistenceWarningTransition {
  warned: boolean;
  show: boolean;
}

export function persistenceWarningTransition(
  persisted: boolean,
  alreadyWarned: boolean,
): PersistenceWarningTransition {
  if (persisted) return { warned: false, show: false };
  if (alreadyWarned) return { warned: true, show: false };
  return { warned: true, show: true };
}
