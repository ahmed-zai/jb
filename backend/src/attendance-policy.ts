export type CheckpointState = 'PENDING' | 'CONFIRMED' | 'MISSED' | 'CANCELLED' | 'EXCUSED';
export interface CheckpointWindow { intervalNumber: number; opensAt: Date; deadlineAt: Date }
export function buildCheckpointSchedule(joinAt: Date, sessionEndAt: Date, intervalSeconds: number, graceSeconds: number): CheckpointWindow[] {
  if (!Number.isFinite(joinAt.getTime()) || !Number.isFinite(sessionEndAt.getTime())) throw new Error('Invalid schedule dates.');
  if (intervalSeconds <= 0 || graceSeconds < 0) throw new Error('Checkpoint policy values are invalid.');
  const windows: CheckpointWindow[] = [];
  for (let n = 1; ; n++) {
    const opensAt = new Date(joinAt.getTime() + n * intervalSeconds * 1000);
    if (opensAt >= sessionEndAt) break;
    windows.push({ intervalNumber: n, opensAt, deadlineAt: new Date(opensAt.getTime() + graceSeconds * 1000) });
  }
  return windows;
}
export function checkpointConfirmationAllowed(input: { state: CheckpointState; now: Date; opensAt: Date; deadlineAt: Date; leftAt: Date | null }): boolean {
  return input.state === 'PENDING' && input.now >= input.opensAt && input.now <= input.deadlineAt && (!input.leftAt || input.now <= input.leftAt);
}
export function attendancePercentage(confirmed: number, expected: number): number | null {
  if (expected <= 0) return null;
  return Math.max(0, Math.min(100, Math.round((confirmed / expected) * 10000) / 100));
}
