import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
const rootEnv = resolve(process.cwd(), '../.env');
dotenv.config({ path: existsSync(rootEnv) ? rootEnv : resolve(process.cwd(), '.env') });
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { PrismaClient, Role, UserStatus, SessionStatus, CheckpointStatus, ParticipationStatus, ProviderStatus } from '@prisma/client';
import { z } from 'zod';
import { buildCheckpointSchedule, checkpointConfirmationAllowed } from './attendance-policy.js';

const prisma = new PrismaClient();
const app = express();
const port = Number(process.env.API_PORT || 4000);
const frontend = (process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:5173').split(',').map(v => v.trim());
const cookieSecure = process.env.COOKIE_SECURE === 'true';
const sessionSecret = process.env.SESSION_SECRET || '';
if (sessionSecret.length < 32 && process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET must contain at least 32 characters in production');
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: (origin, cb) => cb(null, !origin || frontend.includes(origin)), credentials: true }));
app.use(express.json({ limit: '256kb' }));
app.use(cookieParser());
app.use((req, res, next) => { req.headers['x-request-id'] ||= randomUUID(); res.setHeader('x-request-id', req.headers['x-request-id'] as string); next(); });

interface AuthRequest extends Request { user?: { id: string; role: Role; email: string; displayName: string; studentId?: string; teacherId?: string } }
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');
const auth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const raw = req.cookies?.attendance_session;
    if (!raw || raw.length > 256) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Please sign in.' } });
    const row = await prisma.authSession.findUnique({ where: { tokenHash: hashToken(raw) }, include: { user: { include: { student: true, teacher: true } } } });
    if (!row || row.expiresAt <= new Date() || row.user.status !== UserStatus.ACTIVE) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Session expired. Please sign in.' } });
    if ((row.user.role === Role.STUDENT && !row.user.student) || (row.user.role === Role.TEACHER && !row.user.teacher)) return res.status(403).json({ error: { code: 'ACCOUNT_MISCONFIGURED', message: 'Your account profile is incomplete. Contact your administrator.' } });
    req.user = { id: row.user.id, role: row.user.role, email: row.user.universityEmail, displayName: row.user.displayName, studentId: row.user.student?.id, teacherId: row.user.teacher?.id };
    next();
  } catch (e) { next(e); }
};
const roles = (...allowed: Role[]) => (req: AuthRequest, res: Response, next: NextFunction) => req.user && allowed.includes(req.user.role) ? next() : res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have access to this resource.' } });
const audit = async (actorUserId: string | null, action: string, resourceType: string, resourceId: string | null, outcome = 'SUCCESS', requestId?: string) => prisma.auditLog.create({ data: { actorUserId, action, resourceType, resourceId, outcome, requestId } });
const fail = (res: Response, code: string, message: string, status: number) => res.status(status).json({ error: { code, message } });

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/ready', async (_req, res) => { try { await prisma.$queryRaw`SELECT 1`; res.json({ status: 'ready', database: 'connected' }); } catch { fail(res, 'NOT_READY', 'Database is unavailable.', 503); } });
app.post('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false }), async (req, res, next) => {
  try {
    const parsed = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200) }).safeParse(req.body);
    if (!parsed.success) return fail(res, 'INVALID_INPUT', 'Enter a valid email and password.', 400);
    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { universityEmail: email } });
    const valid = user?.passwordHash ? await argon2.verify(user.passwordHash, parsed.data.password).catch(() => false) : false;
    if (!user || !valid || user.status !== UserStatus.ACTIVE) { await audit(user?.id ?? null, 'auth.login', 'user', user?.id ?? null, 'DENIED'); return fail(res, 'INVALID_CREDENTIALS', 'Email or password is incorrect.', 401); }
    const token = randomBytes(32).toString('base64url');
    await prisma.$transaction([prisma.authSession.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000) } }), prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })]);
    await audit(user.id, 'auth.login', 'user', user.id);
    res.cookie('attendance_session', token, { httpOnly: true, secure: cookieSecure, sameSite: 'lax', path: '/', maxAge: 12 * 60 * 60 * 1000 });
    res.json({ user: { id: user.id, email: user.universityEmail, displayName: user.displayName, role: user.role } });
  } catch (e) { next(e); }
});
app.post('/api/auth/logout', auth, async (req: AuthRequest, res, next) => { try { const token = req.cookies.attendance_session as string; await prisma.authSession.deleteMany({ where: { tokenHash: hashToken(token) } }); await audit(req.user!.id, 'auth.logout', 'user', req.user!.id); res.clearCookie('attendance_session', { httpOnly: true, secure: cookieSecure, sameSite: 'lax', path: '/' }); res.status(204).end(); } catch (e) { next(e); } });
app.get('/api/auth/me', auth, (req: AuthRequest, res) => res.json({ user: req.user }));
app.get('/api/student/profile', auth, roles(Role.STUDENT), async (req: AuthRequest, res, next) => { try { res.json(await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, displayName: true, universityEmail: true, role: true, student: { select: { studentNumber: true, department: true } } } })); } catch (e) { next(e); } });
app.get('/api/student/classes', auth, roles(Role.STUDENT), async (req: AuthRequest, res, next) => { try { const data = await prisma.enrollment.findMany({ where: { studentId: req.user!.studentId, status: 'ACTIVE' }, include: { class: { include: { course: true, teacher: { include: { user: { select: { displayName: true } } } }, sessions: { orderBy: { scheduledStartAt: 'desc' }, take: 10, include: { meeting: { select: { id: true, providerStatus: true, scheduledStartAt: true, scheduledEndAt: true } } } } } } } }); res.json({ items: data }); } catch (e) { next(e); } });
app.get('/api/teacher/classes', auth, roles(Role.TEACHER), async (req: AuthRequest, res, next) => { try { res.json({ items: await prisma.classOffering.findMany({ where: { teacherId: req.user!.teacherId }, include: { course: true, _count: { select: { enrollments: true, sessions: true } } } }) }); } catch (e) { next(e); } });
app.get('/api/teacher/classes/:classId/students', auth, roles(Role.TEACHER), async (req: AuthRequest, res, next) => { try { const owned = await prisma.classOffering.findFirst({ where: { id: String(req.params.classId), teacherId: req.user!.teacherId } }); if (!owned) return fail(res, 'NOT_FOUND', 'Class not found.', 404); const items = await prisma.enrollment.findMany({ where: { classId: owned.id, status: 'ACTIVE' }, include: { student: { include: { user: { select: { displayName: true, universityEmail: true } } } } } }); res.json({ items }); } catch (e) { next(e); } });
app.get('/api/student/attendance', auth, roles(Role.STUDENT), async (req: AuthRequest, res, next) => { try { const items = await prisma.attendanceRecord.findMany({ where: { studentId: req.user!.studentId }, orderBy: { calculatedAt: 'desc' }, include: { classSession: { include: { class: { include: { course: true } } } } } }); res.json({ items }); } catch (e) { next(e); } });
app.get('/api/teacher/attendance', auth, roles(Role.TEACHER), async (req: AuthRequest, res, next) => { try { const items = await prisma.attendanceRecord.findMany({ where: { classSession: { class: { teacherId: req.user!.teacherId } } }, orderBy: { calculatedAt: 'desc' }, take: 200, include: { student: { include: { user: { select: { displayName: true } } } }, classSession: { include: { class: { include: { course: true } } } } } }); res.json({ items }); } catch (e) { next(e); } });
app.get('/api/admin/attendance', auth, roles(Role.ADMIN), async (_req, res, next) => { try { res.json({ items: await prisma.attendanceRecord.findMany({ orderBy: { calculatedAt: 'desc' }, take: 500, include: { student: { include: { user: { select: { displayName: true } } } }, classSession: { include: { class: { include: { course: true } } } } } }) }); } catch (e) { next(e); } });
app.get('/api/admin/users', auth, roles(Role.ADMIN), async (_req, res, next) => { try { res.json({ items: await prisma.user.findMany({ select: { id: true, universityEmail: true, displayName: true, role: true, status: true, createdAt: true }, orderBy: { displayName: 'asc' } }) }); } catch (e) { next(e); } });
app.get('/api/admin/audit', auth, roles(Role.ADMIN), async (_req, res, next) => { try { res.json({ items: await prisma.auditLog.findMany({ orderBy: { timestamp: 'desc' }, take: 200 }) }); } catch (e) { next(e); } });
app.get('/api/integrations/status', auth, roles(Role.ADMIN), (_req, res) => res.json({ googleMeet: process.env.GOOGLE_OAUTH_CLIENT_ID && process.env.GOOGLE_OAUTH_CLIENT_SECRET ? 'credentials-present-adapter-not-implemented' : 'not-configured', email: process.env.EMAIL_PROVIDER && process.env.EMAIL_PROVIDER !== 'disabled' ? 'configuration-present-adapter-not-implemented' : 'not-configured', biometric: 'disabled-pending-approved-model-and-consent-policy' }));
app.post('/api/teacher/classes/:classId/meetings', auth, roles(Role.TEACHER), async (req: AuthRequest, res, next) => {
  try {
    const input = z.object({ title: z.string().trim().min(3).max(120), scheduledStartAt: z.string().datetime(), durationMinutes: z.number().int().min(10).max(300), meetingUrl: z.string().url().max(500) }).safeParse(req.body);
    if (!input.success) return fail(res, 'INVALID_INPUT', 'Enter a title, start time, duration, and valid Google Meet URL.', 400);
    const link = new URL(input.data.meetingUrl);
    if (link.protocol !== 'https:' || link.hostname !== 'meet.google.com' || link.port !== '' || !link.pathname || link.pathname === '/' || link.username || link.password) return fail(res, 'INVALID_MEETING_URL', 'Use an HTTPS Google Meet link from meet.google.com.', 400);
    const startAt = new Date(input.data.scheduledStartAt);
    if (startAt.getTime() < Date.now() - 5 * 60_000) return fail(res, 'INVALID_SCHEDULE', 'Meeting start time cannot be more than five minutes in the past.', 400);
    const endAt = new Date(startAt.getTime() + input.data.durationMinutes * 60_000);
    const classId = String(req.params.classId);
    const c = await prisma.classOffering.findFirst({ where: { id: classId, teacherId: req.user!.teacherId } });
    if (!c) return fail(res, 'NOT_FOUND', 'Class not found.', 404);
    const overlap = await prisma.classSession.findFirst({ where: { classId, status: { in: [SessionStatus.SCHEDULED, SessionStatus.ACTIVE] }, scheduledStartAt: { lt: endAt }, scheduledEndAt: { gt: startAt } } });
    if (overlap) return fail(res, 'SCHEDULE_CONFLICT', 'This class already has a session scheduled during that time.', 409);
    const meeting = await prisma.$transaction(async tx => {
      const session = await tx.classSession.create({ data: { classId, sessionType: 'ONLINE', title: input.data.title, scheduledStartAt: startAt, scheduledEndAt: endAt, status: SessionStatus.SCHEDULED, createdBy: req.user!.id, attendancePolicyVersion: process.env.ATTENDANCE_POLICY_VERSION || 'mvp-v1' } });
      return tx.meeting.create({ data: { classSessionId: session.id, provider: 'GOOGLE_MEET', providerStatus: ProviderStatus.CREATED, meetingUrl: link.toString(), title: input.data.title, createdByTeacherId: req.user!.teacherId!, scheduledStartAt: startAt, scheduledEndAt: endAt } });
    });
    await audit(req.user!.id, 'meeting.create_manual_link', 'meeting', meeting.id);
    res.status(201).json({ item: meeting, notice: 'The event and link were added to the university app. The Google Meet room must already exist; this action did not create a room in Google Meet.' });
  } catch (e) { next(e); }
});
app.get('/api/teacher/meetings', auth, roles(Role.TEACHER), async (req: AuthRequest, res, next) => { try { res.json({ items: await prisma.meeting.findMany({ where: { createdByTeacherId: req.user!.teacherId }, orderBy: { scheduledStartAt: 'asc' }, include: { classSession: { include: { class: { include: { course: true } } } } } }) }); } catch (e) { next(e); } });
app.get('/api/student/meetings', auth, roles(Role.STUDENT), async (req: AuthRequest, res, next) => { try { res.json({ items: await prisma.meeting.findMany({ where: { classSession: { class: { enrollments: { some: { studentId: req.user!.studentId, status: 'ACTIVE' } } } } }, orderBy: { scheduledStartAt: 'asc' }, include: { classSession: { include: { class: { include: { course: true } } } } } }) }); } catch (e) { next(e); } });
app.post('/api/student/meetings/:meetingId/join', auth, roles(Role.STUDENT), async (req: AuthRequest, res, next) => { try { const m = await prisma.meeting.findFirst({ where: { id: String(req.params.meetingId), classSession: { class: { enrollments: { some: { studentId: req.user!.studentId, status: 'ACTIVE' } } } } }, include: { classSession: true } }); if (!m) return fail(res, 'NOT_FOUND', 'Meeting not found.', 404); if (m.providerStatus !== ProviderStatus.CREATED || !m.meetingUrl) return fail(res, 'MEETING_UNAVAILABLE', 'This meeting has no verified provider URL and cannot be joined.', 409); const now = new Date(); if (m.classSession.status === SessionStatus.CANCELLED || now < new Date(m.scheduledStartAt.getTime() - 15 * 60 * 1000) || now > m.scheduledEndAt) return fail(res, 'OUTSIDE_JOIN_WINDOW', 'This meeting is not currently open for joining.', 409); let p = await prisma.participationSession.findFirst({ where: { meetingId: m.id, studentId: req.user!.studentId!, status: ParticipationStatus.ACTIVE } }); if (!p) p = await prisma.participationSession.create({ data: { meetingId: m.id, studentId: req.user!.studentId! } }); const schedule = buildCheckpointSchedule(p.appJoinAt, m.scheduledEndAt, Number(process.env.ONLINE_CHECKPOINT_INTERVAL_SECONDS || 600), Number(process.env.ONLINE_CHECKPOINT_GRACE_SECONDS || 120)); for (const window of schedule) await prisma.attendanceCheckpoint.upsert({ where: { participationSessionId_intervalNumber: { participationSessionId: p.id, intervalNumber: window.intervalNumber } }, create: { participationSessionId: p.id, ...window }, update: {} }); await audit(req.user!.id, 'meeting.join', 'meeting', m.id); res.json({ participationId: p.id, appJoinAt: p.appJoinAt, meetingUrl: m.meetingUrl, checkpoints: await prisma.attendanceCheckpoint.findMany({ where: { participationSessionId: p.id }, orderBy: { intervalNumber: 'asc' } }) }); } catch (e) { next(e); } });
app.get('/api/student/meetings/:meetingId/checkpoints', auth, roles(Role.STUDENT), async (req: AuthRequest, res, next) => { try { const p = await prisma.participationSession.findFirst({ where: { meetingId: String(req.params.meetingId), studentId: req.user!.studentId }, orderBy: { appJoinAt: 'desc' } }); if (!p) return fail(res, 'NOT_FOUND', 'Participation session not found.', 404); const now = new Date(); await prisma.attendanceCheckpoint.updateMany({ where: { participationSessionId: p.id, status: CheckpointStatus.PENDING, deadlineAt: { lt: now } }, data: { status: CheckpointStatus.MISSED } }); res.json({ items: await prisma.attendanceCheckpoint.findMany({ where: { participationSessionId: p.id }, orderBy: { intervalNumber: 'asc' } }) }); } catch (e) { next(e); } });
app.post('/api/attendance/checkpoints/:checkpointId/confirm', auth, roles(Role.STUDENT), rateLimit({ windowMs: 60_000, limit: 20 }), async (req: AuthRequest, res, next) => { try { const cp = await prisma.attendanceCheckpoint.findFirst({ where: { id: String(req.params.checkpointId), participationSession: { studentId: req.user!.studentId, status: ParticipationStatus.ACTIVE } }, include: { participationSession: { include: { meeting: true } } } }); if (!cp) return fail(res, 'NOT_FOUND', 'Checkpoint not found.', 404); const now = new Date(); if (cp.status === CheckpointStatus.CONFIRMED) return res.json({ item: cp, idempotent: true }); if (!checkpointConfirmationAllowed({ state: cp.status, now, opensAt: cp.opensAt, deadlineAt: cp.deadlineAt, leftAt: cp.participationSession.appLeaveAt }) || cp.participationSession.meeting.providerStatus === ProviderStatus.CANCELLED) return fail(res, 'CHECKPOINT_CLOSED', 'This checkpoint is not open for confirmation.', 409); const updated = await prisma.attendanceCheckpoint.update({ where: { id: cp.id }, data: { status: CheckpointStatus.CONFIRMED, confirmedAt: now } }); await audit(req.user!.id, 'checkpoint.confirm', 'checkpoint', cp.id); res.json({ item: updated }); } catch (e) { next(e); } });
app.post('/api/student/meetings/:meetingId/leave', auth, roles(Role.STUDENT), async (req: AuthRequest, res, next) => { try { const p = await prisma.participationSession.findFirst({ where: { meetingId: String(req.params.meetingId), studentId: req.user!.studentId, status: ParticipationStatus.ACTIVE } }); if (!p) return fail(res, 'NOT_FOUND', 'Active participation not found.', 404); const now = new Date(); await prisma.$transaction([prisma.participationSession.update({ where: { id: p.id }, data: { status: ParticipationStatus.ENDED, appLeaveAt: now } }), prisma.attendanceCheckpoint.updateMany({ where: { participationSessionId: p.id, status: CheckpointStatus.PENDING, opensAt: { gt: now } }, data: { status: CheckpointStatus.CANCELLED } })]); await audit(req.user!.id, 'meeting.leave', 'meeting', String(req.params.meetingId)); res.json({ leftAt: now }); } catch (e) { next(e); } });

app.use((req, res) => fail(res, 'NOT_FOUND', `Route ${req.method} ${req.path} not found.`, 404));
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => { const requestId = req.headers['x-request-id']; console.error(JSON.stringify({ level: 'error', requestId, message: err instanceof Error ? err.message : 'Unknown error' })); if (!res.headersSent) fail(res, 'INTERNAL_ERROR', 'An unexpected error occurred.', 500); });
const server = app.listen(port, () => console.log(`Attendance API listening on ${port}`));
const shutdown = async () => { server.close(); await prisma.$disconnect(); process.exit(0); };
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
