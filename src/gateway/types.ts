import { z } from "zod/v4"

// The gateway's contracts. Everything that can leave an organization (send, publish, spend, file,
// delete) is described as an Action, proposed for approval, and only executed against a valid
// human approval that is bound to the exact content of that action.

export const ACTION_KINDS = [
  "send_email",
  "post_social",
  "publish_page",
  "spend",
  "file_registry",
  "delete",
  "schedule",
  "other",
] as const
export const actionKind = z.enum(ACTION_KINDS)
export type ActionKind = z.infer<typeof actionKind>

export const actionSchema = z.object({
  kind: actionKind,
  summary: z.string().min(1),
  /** Which connected account acts (e.g. "gmail:org@example.org"). */
  account: z.string().optional(),
  /** Everyone who will receive it. Empty for non-messaging actions. */
  recipients: z.array(z.string()).default([]),
  /** Where it lands: a URL, a registry record, a file path. */
  target: z.string().optional(),
  /** The exact text that will be sent or published. */
  body: z.string().optional(),
  /** Projected cost in USD. */
  costUsd: z.number().min(0).default(0),
  /** Side effects the user did not ask for, listed explicitly. */
  sideEffects: z.array(z.string()).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
})
export type Action = z.infer<typeof actionSchema>

export const DECISIONS = ["approve", "deny", "dismiss"] as const
export const decision = z.enum(DECISIONS)
export type Decision = z.infer<typeof decision>

export const APPROVAL_STATUSES = ["proposed", "approved", "denied", "dismissed", "executed"] as const
export const approvalStatus = z.enum(APPROVAL_STATUSES)
export type ApprovalStatus = z.infer<typeof approvalStatus>

export const approvalSchema = z.object({
  id: z.string(),
  action: actionSchema,
  /** Content hash of the action at proposal time. */
  hash: z.string(),
  status: approvalStatus,
  proposedAt: z.string(),
  decidedAt: z.string().optional(),
  decidedBy: z.string().optional(),
  note: z.string().optional(),
  executedAt: z.string().optional(),
  receiptId: z.string().optional(),
})
export type Approval = z.infer<typeof approvalSchema>

export const receiptSchema = z.object({
  id: z.string(),
  approvalId: z.string(),
  actionHash: z.string(),
  createdAt: z.string(),
  kind: actionKind,
  summary: z.string(),
  account: z.string().optional(),
  read: z.array(z.string()).default([]),
  sent: z.array(z.string()).default([]),
  skipped: z.array(z.string()).default([]),
  sideEffects: z.array(z.string()).default([]),
  costUsd: z.number().min(0).default(0),
  approvedBy: z.string().optional(),
})
export type Receipt = z.infer<typeof receiptSchema>

export const budgetSchema = z.object({
  dailyUsd: z.number().min(0).default(5),
  monthlyUsd: z.number().min(0).default(50),
  dailyTokens: z.number().min(0).default(2_000_000),
  monthlyTokens: z.number().min(0).default(20_000_000),
})
export type Budget = z.infer<typeof budgetSchema>
