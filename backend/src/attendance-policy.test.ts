import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attendancePercentage, buildCheckpointSchedule, checkpointConfirmationAllowed } from './attendance-policy.js';

test('schedule starts after authorized join and ends before session end', () => {
  const join = new Date('2026-01-01T10:00:00Z');
  const result = buildCheckpointSchedule(join, new Date('2026-01-01T10:31:00Z'), 600, 120);
  assert.deepEqual(result.map(x => x.intervalNumber), [1, 2, 3]);
  assert.equal(result[0].opensAt.toISOString(), '2026-01-01T10:10:00.000Z');
  assert.equal(result[0].deadlineAt.toISOString(), '2026-01-01T10:12:00.000Z');
});
test('confirmation is accepted only within its server window and before leaving', () => {
  const opensAt = new Date('2026-01-01T10:10:00Z');
  const deadlineAt = new Date('2026-01-01T10:12:00Z');
  const base = { state: 'PENDING' as const, opensAt, deadlineAt, leftAt: null };
  assert.equal(checkpointConfirmationAllowed({ ...base, now: opensAt }), true);
  assert.equal(checkpointConfirmationAllowed({ ...base, now: new Date(deadlineAt.getTime() + 1) }), false);
  assert.equal(checkpointConfirmationAllowed({ ...base, now: new Date('2026-01-01T10:11:00Z'), leftAt: new Date('2026-01-01T10:10:30Z') }), false);
  assert.equal(checkpointConfirmationAllowed({ ...base, now: new Date('2026-01-01T10:11:00Z'), state: 'MISSED' }), false);
});
test('attendance percentage has an explicit empty denominator', () => {
  assert.equal(attendancePercentage(0, 0), null);
  assert.equal(attendancePercentage(2, 3), 66.67);
  assert.equal(attendancePercentage(7, 3), 100);
});
