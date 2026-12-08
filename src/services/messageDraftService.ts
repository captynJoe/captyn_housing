import { randomUUID } from "node:crypto";
import type { OutboundMessageRecord } from "./outboundMessageService.js";

export interface MessageDraftPersistedState {
  drafts: OutboundMessageRecord[];
}

export type MessageDraftInput = Omit<
  OutboundMessageRecord,
  "id" | "channel" | "createdAt" | "status" | "sentAt" | "failedAt"
>;

export class MessageDraftService {
  private readonly draftsById = new Map<string, OutboundMessageRecord>();
  private stateChangeHandler?: (state: MessageDraftPersistedState) => void | Promise<void>;

  setStateChangeHandler(
    handler?: (state: MessageDraftPersistedState) => void | Promise<void>
  ): void {
    this.stateChangeHandler = handler;
  }

  importState(state: MessageDraftPersistedState | null | undefined): void {
    this.draftsById.clear();
    for (const draft of Array.isArray(state?.drafts) ? state.drafts : []) {
      if (!draft?.id || !draft?.body || draft.status !== "draft") continue;
      this.draftsById.set(draft.id, { ...draft, status: "draft" });
    }
  }

  exportState(): MessageDraftPersistedState {
    return { drafts: this.sortedDrafts().map((draft) => ({ ...draft })) };
  }

  create(input: MessageDraftInput): OutboundMessageRecord {
    const now = new Date().toISOString();
    const draft: OutboundMessageRecord = {
      ...input,
      id: randomUUID(),
      channel: "sms",
      status: "draft",
      createdAt: now,
      sentAt: undefined,
      failedAt: undefined,
      error: undefined
    };
    this.draftsById.set(draft.id, draft);
    this.emitStateChange();
    return { ...draft };
  }

  get(id: string): OutboundMessageRecord | null {
    const draft = this.draftsById.get(String(id ?? "").trim());
    return draft ? { ...draft } : null;
  }

  update(id: string, patch: { title?: string; body: string }): OutboundMessageRecord | null {
    const key = String(id ?? "").trim();
    const current = this.draftsById.get(key);
    if (!current) return null;
    const updated: OutboundMessageRecord = {
      ...current,
      title: String(patch.title ?? "").trim() || undefined,
      body: String(patch.body ?? "").trim(),
      error: undefined
    };
    if (!updated.body) throw new Error("MESSAGE_DRAFT_BODY_REQUIRED");
    this.draftsById.set(key, updated);
    this.emitStateChange();
    return { ...updated };
  }

  remove(id: string): OutboundMessageRecord | null {
    const key = String(id ?? "").trim();
    const draft = this.draftsById.get(key);
    if (!draft) return null;
    this.draftsById.delete(key);
    this.emitStateChange();
    return { ...draft };
  }

  list(options: { buildingId?: string; buildingIds?: Iterable<string>; limit?: number } = {}) {
    const buildingId = String(options.buildingId ?? "").trim();
    const buildingIds = options.buildingIds
      ? new Set([...options.buildingIds].map((id) => String(id ?? "").trim()).filter(Boolean))
      : null;
    const limit = Math.min(Math.max(Math.trunc(Number(options.limit ?? 500)), 1), 500);
    return this.sortedDrafts()
      .filter((draft) => {
        if (buildingId) return draft.buildingId === buildingId;
        return !buildingIds || (draft.buildingId ? buildingIds.has(draft.buildingId) : false);
      })
      .slice(0, limit)
      .map((draft) => ({ ...draft }));
  }

  private sortedDrafts(): OutboundMessageRecord[] {
    return [...this.draftsById.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  private emitStateChange(): void {
    if (!this.stateChangeHandler) return;
    void Promise.resolve(this.stateChangeHandler(this.exportState())).catch((error) => {
      console.error("Failed to persist message drafts", error);
    });
  }
}
