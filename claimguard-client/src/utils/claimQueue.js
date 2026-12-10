export function waitingOnDoctor(claim) {
  return (claim.doctors ?? []).some((doctor) => !doctor.confirmed);
}

export function columnFor(claim) {
  if (claim.status === 'DRAFT') return 'fix';
  if (
    (claim.status === 'CHECKED_FLAGGED' || claim.status === 'CHECKED_CLEAN') &&
    waitingOnDoctor(claim)
  ) {
    return 'doctor';
  }
  if (claim.status === 'CHECKED_FLAGGED') return 'fix';
  if (claim.status === 'CHECKED_CLEAN') return 'ready';
  return null;
}

export function primaryFlag(claim) {
  const flags = claim.riskFlags ?? [];
  if (waitingOnDoctor(claim)) {
    return flags.find((flag) => flag.conditionField === 'doctorConfirmation') ?? flags[0];
  }
  return flags.find((flag) => flag.conditionField !== 'doctorConfirmation') ?? flags[0];
}
