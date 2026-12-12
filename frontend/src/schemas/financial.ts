import { z } from 'zod';

export const splitModeSchema = z.enum(['equal', 'exact', 'percentage', 'ratio', 'by_item']);

export const createExpenseSchema = z.object({
  teamId: z.string().uuid(),
  title: z.string().trim().min(1, 'Title is required').max(160),
  description: z.string().max(1000).optional(),
  amountPaise: z.number().int().positive('Amount must be greater than zero'),
  paidBy: z.string().uuid(),
  splitMode: splitModeSchema,
  categoryId: z.string().uuid().nullable().optional(),
  groupId: z.string().uuid().nullable().optional(),
  expenseDate: z.string().optional(),
  receiptPath: z.string().nullable().optional(),
  idempotencyKey: z.string().min(8).optional(),
  splits: z
    .array(
      z.object({
        user_id: z.string().uuid(),
        share_paise: z.number().int().nonnegative(),
        share_ratio: z.number().positive().optional(),
        share_percent: z.number().nonnegative().optional(),
        item_label: z.string().optional(),
      }),
    )
    .min(1),
});

export const createDirectDebtSchema = z
  .object({
    teamId: z.string().uuid(),
    debtorId: z.string().uuid(),
    creditorId: z.string().uuid(),
    amountPaise: z.number().int().positive(),
    note: z.string().max(500).optional(),
    dueDate: z.string().optional(),
    idempotencyKey: z.string().min(8).optional(),
  })
  .refine((d) => d.debtorId !== d.creditorId, {
    message: 'Debtor and creditor must be different members',
  });

export const recordPaymentSchema = z
  .object({
    teamId: z.string().uuid(),
    payerId: z.string().uuid(),
    payeeId: z.string().uuid(),
    amountPaise: z.number().int().positive(),
    method: z.enum(['upi', 'cash', 'bank', 'other']).default('upi'),
    referenceNo: z.string().max(120).optional(),
    proofPath: z.string().nullable().optional(),
    note: z.string().max(500).optional(),
    idempotencyKey: z.string().min(8).optional(),
    allocations: z
      .array(
        z.object({
          obligation_id: z.string().uuid(),
          allocated_paise: z.number().int().positive(),
        }),
      )
      .optional(),
  })
  .refine((d) => d.payerId !== d.payeeId, {
    message: 'Payer and payee must be different members',
  });

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type CreateDirectDebtInput = z.infer<typeof createDirectDebtSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
