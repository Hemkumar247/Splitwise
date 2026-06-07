import { z } from "zod";

export const signUpSchema = z.object({
  email: z.email(),
  fullName: z.string().trim().min(2).max(80),
  password: z.string().min(8).max(100),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(100),
});

export const profileSchema = z.object({
  avatarUrl: z.url().optional().or(z.literal("")),
  fullName: z.string().trim().min(2).max(80),
});

export const friendRequestSchema = z.object({
  expenseId: z.string().trim().regex(/^EXP_[A-Z0-9]{6}$/),
});

export const friendResponseSchema = z.object({
  friendshipId: z.uuid(),
  status: z.enum(["accepted", "declined"]),
});

export const groupSchema = z.object({
  description: z.string().trim().max(180).optional().or(z.literal("")),
  name: z.string().trim().min(2).max(80),
});

export const inviteMemberSchema = z.object({
  expenseId: z.string().trim().regex(/^EXP_[A-Z0-9]{6}$/),
  groupId: z.uuid(),
});

export const settlementSchema = z.object({
  amount: z.coerce.number().positive().max(10000000),
  groupId: z.string().uuid().optional().or(z.literal("")),
  note: z.string().trim().max(240).optional().or(z.literal("")),
  payerId: z.uuid(),
  receiverId: z.uuid(),
  settledAt: z.string().min(1),
});

export const settingsSchema = z.object({
  preferredCurrency: z.string().trim().length(3),
  themePreference: z.enum(["system", "light", "dark"]),
});

export const expenseParticipantSchema = z.object({
  participantId: z.uuid(),
  shareAmount: z.coerce.number().min(0).optional(),
  sharePercentage: z.coerce.number().min(0).max(100).optional(),
});

export const expenseSchema = z.object({
  amount: z.coerce.number().positive().max(10000000),
  currencyCode: z.string().trim().length(3),
  description: z.string().trim().min(2).max(120),
  expenseDate: z.string().min(1),
  groupId: z.string().uuid().optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  paidBy: z.uuid(),
  splitType: z.enum(["equal", "percentage", "exact"]),
  participants: z.array(expenseParticipantSchema).min(2),
});

export function parseJsonField<T>(
  rawValue: FormDataEntryValue | null,
  schema: z.ZodType<T>,
) {
  if (!rawValue || typeof rawValue !== "string") {
    throw new Error("Missing serialized field.");
  }

  const parsed = JSON.parse(rawValue);
  return schema.parse(parsed);
}
