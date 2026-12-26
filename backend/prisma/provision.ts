import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
const rootEnv = resolve(process.cwd(), '../.env');
dotenv.config({ path: existsSync(rootEnv) ? rootEnv : resolve(process.cwd(), '.env') });
import { PrismaClient, Role } from '@prisma/client';
import argon2 from 'argon2';
import { z } from 'zod';
const prisma = new PrismaClient();
const input = z.object({
  email: z.string().email().max(254).transform(v => v.trim().toLowerCase()),
  password: z.string().min(12).max(200),
  displayName: z.string().trim().min(2).max(120),
  role: z.nativeEnum(Role),
  studentNumber: z.string().trim().min(1).max(50).optional(),
  department: z.string().trim().min(1).max(100).optional(),
  staffNumber: z.string().trim().min(1).max(50).optional()
}).superRefine((v, ctx) => {
  if (v.role === Role.STUDENT && !v.studentNumber) ctx.addIssue({ code: 'custom', path: ['studentNumber'], message: 'studentNumber is required for a student.' });
  if (v.role !== Role.STUDENT && v.studentNumber) ctx.addIssue({ code: 'custom', path: ['studentNumber'], message: 'studentNumber is only valid for a student.' });
  if (v.role === Role.TEACHER && !v.staffNumber) ctx.addIssue({ code: 'custom', path: ['staffNumber'], message: 'staffNumber is required for a teacher.' });
  if (v.role !== Role.TEACHER && v.staffNumber) ctx.addIssue({ code: 'custom', path: ['staffNumber'], message: 'staffNumber is only valid for a teacher.' });
});
const parsed = input.safeParse({ email: process.env.PROVISION_EMAIL, password: process.env.PROVISION_PASSWORD, displayName: process.env.PROVISION_NAME, role: process.env.PROVISION_ROLE, studentNumber: process.env.PROVISION_STUDENT_NUMBER, department: process.env.PROVISION_DEPARTMENT, staffNumber: process.env.PROVISION_STAFF_NUMBER });
if (!parsed.success) {
  console.error(parsed.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('\n'));
  process.exitCode = 1;
} else {
  const data = parsed.data;
  const passwordHash = await argon2.hash(data.password, { type: argon2.argon2id });
  await prisma.$transaction(async tx => {
    const user = await tx.user.create({ data: { universityEmail: data.email, passwordHash, displayName: data.displayName, role: data.role } });
    if (data.role === Role.STUDENT) await tx.student.create({ data: { userId: user.id, studentNumber: data.studentNumber!, department: data.department } });
    if (data.role === Role.TEACHER) await tx.teacher.create({ data: { userId: user.id, staffNumber: data.staffNumber!, department: data.department } });
  });
  console.log(`Provisioned ${data.role.toLowerCase()} account ${data.email}.`);
}
await prisma.$disconnect();
