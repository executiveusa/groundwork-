import { actionHash, shortId } from "./hash.js"
import { type Action, type Approval, type Decision, approvalSchema } from "./types.js"

// The approval state machine.
//
//   proposed ──approve──▶ approved ──execute──▶ executed
//      │
//      ├──deny────▶ denied      (do not do this, explain why)
//      └──dismiss─▶ dismissed   (do not do this, and stop asking about it)
//
// Nothing executes except an "approved" record whose hash still matches the action that is about
// to run. Rewriting the action after approval invalidates the approval.

export class ApprovalError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ApprovalError"
  }
}

export function proposeAction(action: Action, now = new Date().toISOString()): Approval {
  const parsed = approvalSchema.parse({
    id: shortId(),
    action,
    hash: actionHash(action),
    status: "proposed",
    proposedAt: now,
  })
  return parsed
}

export function decide(approval: Approval, decision: Decision, opts: { by?: string; note?: string; now?: string } = {}): Approval {
  if (approval.status !== "proposed") {
    throw new ApprovalError(`Action ${approval.id} is already ${approval.status}; it cannot be decided again.`)
  }

  const status = decision === "approve" ? "approved" : decision === "deny" ? "denied" : "dismissed"

  return approvalSchema.parse({
    ...approval,
    status,
    decidedAt: opts.now ?? new Date().toISOString(),
    decidedBy: opts.by,
    note: opts.note,
  })
}

/**
 * The gate every executor must pass. Returns the approval when it is valid, throws otherwise.
 *
 * Checks: status is approved, and the action about to run hashes to the same value the human
 * approved. A rewritten action — different recipients, different body, different cost — fails here.
 */
export function assertApproved(approval: Approval, currentAction: Action): Approval {
  if (approval.status !== "approved") {
    throw new ApprovalError(`Action ${approval.id} is ${approval.status}; it was never approved.`)
  }

  const current = actionHash(currentAction)
  if (current !== approval.hash) {
    throw new ApprovalError(
      `Action ${approval.id} changed after approval (approved ${approval.hash.slice(0, 12)}, now ${current.slice(0, 12)}). A new approval is required.`,
    )
  }

  return approval
}

/** Human-readable card. This is what an owner sees before answering. */
export function approvalCard(approval: Approval): string {
  const a = approval.action
  const lines = [
    `Action ${approval.id}`,
    `Kind:    ${a.kind}`,
    `Summary: ${a.summary}`,
  ]
  if (a.account) lines.push(`Account: ${a.account}`)
  if (a.recipients.length) lines.push(`To:      ${a.recipients.join(", ")}`)
  if (a.target) lines.push(`Target:  ${a.target}`)
  if (a.costUsd > 0) lines.push(`Cost:    $${a.costUsd.toFixed(2)}`)
  if (a.sideEffects.length) {
    lines.push("Side effects (not requested by you):")
    for (const s of a.sideEffects) lines.push(`  - ${s}`)
  }
  if (a.body) {
    lines.push("Exact content that will be sent:")
    lines.push("---")
    lines.push(a.body)
    lines.push("---")
  }
  lines.push(`Content hash: ${approval.hash}`)
  lines.push("Answer: approve | deny | dismiss")
  return lines.join("\n")
}
