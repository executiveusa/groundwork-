import { describe, expect, it } from "vitest"
import { decide, proposeAction } from "../src/gateway/index.js"
import { campaignPlan, draftBriefs, finalizeDrafts, founderContext, interviewQuestions, planAction, reviewPackets, type Intake } from "../src/founder/intelligence.js"

const at = "2026-12-01T10:00:00Z"
const values = {
  origin: "We started repairing tools.",
  mission: "We teach equipment maintenance.",
  audience: "Local workshop owners.",
  offer: "A maintenance workshop.",
  differentiation: "We explain each repair in ordinary language.",
  evidence: "The workshop has a published repair guide.",
  objective: "Receive three workshop inquiries.",
  destination: "https://example.org/workshop",
  voice: "I like to explain the work at the bench.",
  constraints: "No customer names or invented results.",
  authority: "The owner reviews every post.",
}
function fixture(): Intake {
  return {
    slug: "fixture", organization: "Fictional repair workshop", mode: "business", locale: "en",
    consent: { by: "fixture-owner", at, aiProcessing: true, transcriptUse: true },
    sources: [
      { id: "founder", kind: "interview", locator: "fixture:founder", capturedAt: at, text: Object.values(values).join("\n"), authorized: true, draftUse: true },
      { id: "guide", kind: "document", locator: "fixture:guide", capturedAt: at, text: values.evidence, authorized: true, draftUse: true },
    ],
    answers: Object.entries(values).map(([field, excerpt]) => ({
      id: field, field: field as Intake["answers"][number]["field"], sourceId: field === "evidence" ? "guide" : "founder", excerpt,
      status: field === "evidence" ? "verified_fact" : field === "mission" || field === "offer" || field === "voice" ? "approved_opinion" : "internal",
      draftUse: ["evidence", "mission", "offer", "voice"].includes(field), reviewedBy: "fixture-owner", reviewedAt: at,
    })),
    unresolved: [], bannedPhrases: ["four areas one next step"],
  }
}
const planInput = {
  questions: ["What is the workshop?", "How is it taught?", "Who is it for?", "How can I join?"],
  topics: [
    { id: "learn", role: "learn", topic: "Maintenance", anchorIds: ["mission"] },
    { id: "see", role: "see", topic: "Repair guide", anchorIds: ["evidence"] },
    { id: "experience", role: "experience", topic: "Workshop", anchorIds: ["offer"] },
  ],
}
function run() {
  const context = founderContext(fixture(), "fixture")
  const plan = campaignPlan(context, planInput, "pilot")
  const approval = decide(proposeAction(planAction(context, plan)), "approve", { by: "fixture-owner" })
  const briefs = draftBriefs(context, plan, approval)
  const drafts = briefs.map((b, i) => {
    const a = b.anchors[0]!
    return { postId: b.postId, taskDigest: b.taskDigest, writerId: "writer-" + i, text: a.excerpt, claims: [{ assertion: a.excerpt, anchorId: a.id }] }
  })
  const packets = reviewPackets(briefs, drafts)
  const reviews = ["fact", "cold"].map(kind => ({ kind, reviewerId: kind + "-reviewer", draftSetDigest: packets.draftSetDigest,
    judgments: drafts.map(d => ({ postId: d.postId, verdict: "pass", issues: [] })) }))
  return { context, plan, approval, briefs, drafts, reviews, packets }
}
describe("founder intelligence", () => {
  it("returns source-linked context without raw source text", () => {
    const ctx = founderContext(fixture(), "fixture")
    expect(ctx.complete).toBe(true)
    expect(ctx.anchors.map(a => a.id)).toContain("evidence")
    expect(ctx.anchors[0]?.source.sha256).toHaveLength(64)
    expect("text" in ctx.anchors[0]!.source).toBe(false)
  })
  it("asks only unresolved questions and adds nonprofit requirements", () => {
    expect(interviewQuestions("business", "en", ["origin"]).some(q => q.field === "origin")).toBe(false)
    expect(interviewQuestions("nonprofit", "es").some(q => q.field === "legal_identity")).toBe(true)
    expect(founderContext({ ...fixture(), mode: "nonprofit" }, "fixture").complete).toBe(false)
  })
  it("blocks missing consent and wrong tenant", () => {
    expect(() => founderContext({ ...fixture(), consent: { ...fixture().consent, aiProcessing: false } }, "fixture")).toThrow()
    expect(() => founderContext(fixture(), "other")).toThrow(/Tenant/)
  })
  it("rejects a fabricated excerpt", () => {
    const f = fixture(); f.answers[0]!.excerpt = "Made up."
    expect(() => founderContext(f, "fixture")).toThrow(/Excerpt/)
  })
  it("does not elevate testimony into verified fact", () => {
    const f = fixture(); f.answers[0]!.status = "verified_fact"
    expect(() => founderContext(f, "fixture")).toThrow(/testimony/)
  })
  it("blocks publication use without source permission", () => {
    const f = fixture(); f.sources[0]!.draftUse = false
    expect(() => founderContext(f, "fixture")).toThrow(/permission/)
  })
  it("flags conflicting or missing answers instead of silently selecting", () => {
    const f = fixture()
    f.answers.push({ ...f.answers[0]!, id: "conflict", excerpt: values.mission })
    const ctx = founderContext(f, "fixture")
    expect(ctx.conflicts).toContain("origin"); expect(ctx.complete).toBe(false)
    expect(() => campaignPlan(ctx, planInput, "pilot")).toThrow(/incomplete/)
  })
  it("requires approved anchors and binds exact topic plan to the existing gateway", () => {
    const r = run()
    expect(() => draftBriefs(r.context, r.plan, proposeAction(planAction(r.context, r.plan)))).toThrow(/approved/)
    expect(() => draftBriefs(r.context, { ...r.plan, objective: "changed" }, r.approval)).toThrow(/changed/)
    const p = structuredClone(planInput); p.topics[0]!.anchorIds = ["authority"]
    expect(() => campaignPlan(r.context, p, "pilot")).toThrow(/anchor/)
  })
  it("exports Social Drops strategy input and isolates per-post evidence", () => {
    const r = run()
    expect(r.plan.socialDropsInput.questions).toHaveLength(4)
    expect(r.briefs.map(b => b.anchors.map(a => a.id))).toEqual([["mission"], ["evidence"], ["offer"]])
    expect(r.briefs[0]?.taskDigest).not.toBe(r.briefs[1]?.taskDigest)
    expect("anchors" in r.packets.cold.posts[0]!).toBe(false)
    expect("instruction" in r.packets.cold.posts[0]!).toBe(false)
  })
  it("rejects same writer, stale draft, unsupported claims and banned copy", () => {
    const r = run()
    const a = structuredClone(r.drafts); a[1]!.writerId = a[0]!.writerId
    expect(() => reviewPackets(r.briefs, a)).toThrow(/writer/)
    const b = structuredClone(r.drafts); b[0]!.taskDigest = "0".repeat(64)
    expect(() => reviewPackets(r.briefs, b)).toThrow(/stale/)
    const c = structuredClone(r.drafts); c[0]!.claims[0]!.anchorId = "evidence"
    expect(() => reviewPackets(r.briefs, c)).toThrow(/claim/)
    const d = structuredClone(r.drafts); d[0]!.text += " Four areas, one next step."
    expect(() => reviewPackets(r.briefs, d)).toThrow(/Banned/)
  })
  it("blocks self-review, stale review, failures and missing review", () => {
    const r = run()
    const a = structuredClone(r.reviews); a[0]!.reviewerId = r.drafts[0]!.writerId
    expect(() => finalizeDrafts(r.briefs, r.drafts, a)).toThrow(/context/)
    const b = structuredClone(r.reviews); b[0]!.draftSetDigest = "0".repeat(64)
    expect(() => finalizeDrafts(r.briefs, r.drafts, b)).toThrow(/different/)
    const c = structuredClone(r.reviews); c[1]!.judgments[0]!.verdict = "revise"
    expect(() => finalizeDrafts(r.briefs, r.drafts, c)).toThrow(/cleared/)
    expect(() => finalizeDrafts(r.briefs, r.drafts, [r.reviews[0]])).toThrow()
  })
  it("delivers three fixture drafts for human review, never publication", () => {
    const r = run()
    const out = finalizeDrafts(r.briefs, r.drafts, r.reviews)
    expect(out.status).toBe("ready_for_human_review")
    expect(out.drafts).toHaveLength(3)
    expect(out.publishAuthorized).toBe(false)
  })
})
