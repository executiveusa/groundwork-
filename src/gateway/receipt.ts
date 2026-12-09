import { shortId } from "./hash.js"
import { type Approval, type Receipt, receiptSchema } from "./types.js"

// A receipt is produced on request and answers: what did you read, what did you send, what did
// you not touch, and what did it cost. It is written against the approval that authorised it.

export type ReceiptInput = {
  approval: Approval
  read?: string[]
  sent?: string[]
  skipped?: string[]
  now?: string
}

export function buildReceipt(input: ReceiptInput): Receipt {
  const a = input.approval
  return receiptSchema.parse({
    id: shortId("rcpt"),
    approvalId: a.id,
    actionHash: a.hash,
    createdAt: input.now ?? new Date().toISOString(),
    kind: a.action.kind,
    summary: a.action.summary,
    account: a.action.account,
    read: input.read ?? [],
    sent: input.sent ?? [],
    skipped: input.skipped ?? [],
    sideEffects: a.action.sideEffects,
    costUsd: a.action.costUsd,
    approvedBy: a.decidedBy,
  })
}

export function renderReceipt(receipt: Receipt): string {
  const lines = [
    `Receipt ${receipt.id}`,
    `Action:    ${receipt.summary} (${receipt.kind})`,
    `Approved:  ${receipt.approvedBy ?? "unknown"}`,
    `At:        ${receipt.createdAt}`,
    `Cost:      $${receipt.costUsd.toFixed(2)}`,
  ]
  if (receipt.account) lines.push(`Account:   ${receipt.account}`)
  lines.push(`Read (${receipt.read.length}):`)
  for (const r of receipt.read) lines.push(`  - ${r}`)
  lines.push(`Sent (${receipt.sent.length}):`)
  for (const s of receipt.sent) lines.push(`  - ${s}`)
  lines.push(`Not touched (${receipt.skipped.length}):`)
  for (const s of receipt.skipped) lines.push(`  - ${s}`)
  if (receipt.sideEffects.length) {
    lines.push(`Side effects (${receipt.sideEffects.length}):`)
    for (const s of receipt.sideEffects) lines.push(`  - ${s}`)
  }
  return lines.join("\n")
}
