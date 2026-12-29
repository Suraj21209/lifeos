import type { Dataset } from "@/lib/data/collections";
import type { DayKey, Profile } from "@/types/domain";

/** Everything the cross-module insights need, at one moment. */
export interface Snapshot {
  today: DayKey;
  hour: number;
  profile: Profile | null;
  data: Dataset;
}
