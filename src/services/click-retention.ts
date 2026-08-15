type ClickEventRetentionDb = {
  clickEvent: {
    deleteMany(args: { where: { clickedAt: { lt: Date } } }): Promise<unknown>;
  };
};

type RetentionOptions = {
  now?: Date;
  retentionDays?: number;
  force?: boolean;
};

let nextPruneAt = 0;
const PRUNE_INTERVAL_MS = 60 * 60 * 1000;

function normalizedRetentionDays(value: number | undefined) {
  return Number.isInteger(value) && value !== undefined && value >= 1 && value <= 3650 ? value : 90;
}

export async function maybePruneExpiredClickEvents(db: ClickEventRetentionDb, options: RetentionOptions = {}) {
  const now = options.now ?? new Date();
  if (!options.force && now.getTime() < nextPruneAt) return;
  nextPruneAt = now.getTime() + PRUNE_INTERVAL_MS;

  const retentionDays = normalizedRetentionDays(options.retentionDays);
  const cutoff = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000);
  try {
    await db.clickEvent.deleteMany({ where: { clickedAt: { lt: cutoff } } });
  } catch {
    console.error("Não foi possível aplicar a retenção das métricas anônimas de clique");
  }
}
