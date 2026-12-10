import { columnFor, primaryFlag } from './claimQueue';

const doctor = (confirmed) => ({ confirmed });

test('a draft stays in needs fix even when a doctor has not confirmed', () => {
  expect(columnFor({ status: 'DRAFT', doctors: [doctor(false)] })).toBe('fix');
});

test('a flagged claim with an unconfirmed doctor waits for the doctor', () => {
  expect(columnFor({
    status: 'CHECKED_FLAGGED',
    doctors: [doctor(false)],
  })).toBe('doctor');
});

test('a flagged claim moves to needs fix after every doctor confirms', () => {
  expect(columnFor({
    status: 'CHECKED_FLAGGED',
    doctors: [doctor(true)],
  })).toBe('fix');
});

test('a clean confirmed claim is ready to submit', () => {
  expect(columnFor({
    status: 'CHECKED_CLEAN',
    doctors: [doctor(true)],
  })).toBe('ready');
});

test('submitted claims leave the queue', () => {
  expect(columnFor({ status: 'SUBMITTED', doctors: [doctor(true)] })).toBeNull();
});

test('the doctor column leads with the confirmation flag', () => {
  const claim = {
    doctors: [doctor(false)],
    riskFlags: [
      { ruleName: 'Modifier', conditionField: null },
      { ruleName: 'Doctor confirmation', conditionField: 'doctorConfirmation' },
    ],
  };
  expect(primaryFlag(claim).ruleName).toBe('Doctor confirmation');
});
