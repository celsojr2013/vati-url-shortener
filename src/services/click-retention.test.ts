import { describe, expect, it, vi } from "vitest";
import { maybePruneExpiredClickEvents } from "./click-retention";

describe("retenção de eventos de clique", () => {
  it("remove eventos anteriores ao prazo configurado", async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 2 });
    const now = new Date("2026-08-15T12:00:00.000Z");

    await maybePruneExpiredClickEvents(
      { clickEvent: { deleteMany } },
      { now, retentionDays: 90, force: true },
    );

    expect(deleteMany).toHaveBeenCalledWith({
      where: { clickedAt: { lt: new Date("2026-05-17T12:00:00.000Z") } },
    });
  });

  it("não propaga falha da limpeza para o redirect", async () => {
    const deleteMany = vi.fn().mockRejectedValue(new Error("indisponível"));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(
      maybePruneExpiredClickEvents(
        { clickEvent: { deleteMany } },
        { now: new Date("2026-08-15T12:00:00.000Z"), retentionDays: 90, force: true },
      ),
    ).resolves.toBeUndefined();
    expect(consoleError).toHaveBeenCalledOnce();
    consoleError.mockRestore();
  });
});
