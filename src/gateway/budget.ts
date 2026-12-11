import { type Budget, budgetSchema } from "./types.js"

// Per-organization budget meter. An always-on agent on a metered model is an unbounded bill
// without a ceiling, so every reasoning call charges the meter first and is refused when the
// ceiling is reached. Degradation (lower thinking level, fewer crawls) happens upstream; the
// meter only refuses and reports.

export type Charge = { ts: string; costUsd: number; tokens: number; label: string }

export type BudgetState = {
  budget: Budget
  charges: Charge[]
}

export class BudgetError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "BudgetError"
  }
}

export function emptyBudgetState(budget?: Partial<Budget>): BudgetState {
  return { budget: budgetSchema.parse(budget ?? {}), charges: [] }
}

const dayKey = (iso: string) => iso.slice(0, 10)
const monthKey = (iso: string) => iso.slice(0, 7)

export function budgetStatus(state: BudgetState, now = new Date().toISOString()): {
  budget: Budget
  dayUsd: number
  monthUsd: number
  dayTokens: number
  monthTokens: number
  over: boolean
  reasons: string[]
} {
  const d = dayKey(now)
  const m = monthKey(now)
  const day = state.charges.filter((c) => dayKey(c.ts) === d)
  const month = state.charges.filter((c) => monthKey(c.ts) === m)

  const dayUsd = day.reduce((s, c) => s + c.costUsd, 0)
  const monthUsd = month.reduce((s, c) => s + c.costUsd, 0)
  const dayTokens = day.reduce((s, c) => s + c.tokens, 0)
  const monthTokens = month.reduce((s, c) => s + c.tokens, 0)

  const reasons: string[] = []
  if (dayUsd >= state.budget.dailyUsd) reasons.push(`daily spend $${dayUsd.toFixed(2)} >= $${state.budget.dailyUsd.toFixed(2)}`)
  if (monthUsd >= state.budget.monthlyUsd) reasons.push(`monthly spend $${monthUsd.toFixed(2)} >= $${state.budget.monthlyUsd.toFixed(2)}`)
  if (dayTokens >= state.budget.dailyTokens) reasons.push(`daily tokens ${dayTokens} >= ${state.budget.dailyTokens}`)
  if (monthTokens >= state.budget.monthlyTokens) reasons.push(`monthly tokens ${monthTokens} >= ${state.budget.monthlyTokens}`)

  return { budget: state.budget, dayUsd, monthUsd, dayTokens, monthTokens, over: reasons.length > 0, reasons }
}

/**
 * Charge the meter, or refuse. Returns the new state; throws BudgetError when a ceiling is hit.
 * `tokens` counts input + output + thought tokens.
 */
export function charge(state: BudgetState, input: { costUsd: number; tokens: number; label: string; now?: string }): BudgetState {
  const now = input.now ?? new Date().toISOString()
  const next: BudgetState = {
    budget: state.budget,
    charges: [...state.charges, { ts: now, costUsd: input.costUsd, tokens: input.tokens, label: input.label }],
  }

  const status = budgetStatus(next, now)
  if (status.over) throw new BudgetError(`Budget ceiling reached: ${status.reasons.join("; ")}`)

  return next
}
