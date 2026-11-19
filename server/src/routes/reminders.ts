import { Router } from 'express';
import { addDays, reminderActionSchema, todayIso } from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, uid } from '../lib/http';
import { dateIn } from '../lib/serialize';
import { dueDateOfKey } from '../lib/reminders';
import { sq } from '@kopeja/shared';

export const remindersRouter = Router();

const KEY_RE = /^(VACCINE_OVERDUE|VACCINE_SOON|CALVING_SOON|DRY_OFF|HEAT_SOON|WITHDRAWAL|NO_EAR_TAG):[cf]\d+:[0-9A-Za-z]+:(\d{4}-\d{2}-\d{2}|none)$/;

function parse(body: unknown) {
  const input = reminderActionSchema.parse(body);
  if (!KEY_RE.test(input.key)) throw new AppError(400, sq.errors.reminders.invalidKey);
  return input;
}

/** "U krye": the reminder disappears (a new reminder with a different date would show again). */
remindersRouter.post('/done', async (req, res) => {
  const userId = uid(req);
  const { key } = parse(req.body);
  const today = todayIso();
  const dueDate = dateIn(dueDateOfKey(key, today))!;
  await prisma.reminderState.upsert({
    where: { userId_sourceKey: { userId, sourceKey: key } },
    create: { userId, sourceKey: key, dueDate, status: 'DONE' },
    update: { status: 'DONE', snoozedUntil: null },
  });
  res.json({ ok: true });
});

/** "Shtyje": hidden for 1, 3 or 7 days. */
remindersRouter.post('/snooze', async (req, res) => {
  const userId = uid(req);
  const { key, days } = parse(req.body);
  if (!days) throw new AppError(400, sq.errors.reminders.chooseDays, { days: sq.errors.reminders.chooseDaysField });
  const today = todayIso();
  const dueDate = dateIn(dueDateOfKey(key, today))!;
  const snoozedUntil = dateIn(addDays(today, days))!;
  await prisma.reminderState.upsert({
    where: { userId_sourceKey: { userId, sourceKey: key } },
    create: { userId, sourceKey: key, dueDate, status: 'SNOOZED', snoozedUntil },
    update: { status: 'SNOOZED', snoozedUntil },
  });
  res.json({ ok: true, snoozedUntil: addDays(today, days) });
});

/** Brings a reminder back (undo). */
remindersRouter.post('/undo', async (req, res) => {
  const { key } = parse(req.body);
  await prisma.reminderState.deleteMany({ where: { userId: uid(req), sourceKey: key } });
  res.json({ ok: true });
});
