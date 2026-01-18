import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

export interface EventStats {
  [eventKey: string]: {
    eligibleParticipants: number;
    eligibleAdults: number;
    redeemedParticipants: number;
    redeemedAdults: number;
  };
}

// Get aggregated event stats
export async function getEventStats(year: string): Promise<EventStats> {
  const statsRef = doc(db, "years", year, "aggregations", "eventStats");
  const statsSnap = await getDoc(statsRef);

  if (statsSnap.exists()) {
    return statsSnap.data() as EventStats;
  }

  return {};
}

// Rebuild event stats (admin function)
export async function rebuildEventStats(year: string) {
  // This would rebuild stats from scratch
  // For now, just return empty stats
  const statsRef = doc(db, "years", year, "aggregations", "eventStats");
  await setDoc(statsRef, {});
}
