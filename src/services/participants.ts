import { db } from "@/lib/firebase";
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  writeBatch,
} from "firebase/firestore";

export interface EventSchedule {
  date: string;
  openTime: string;
  closeTime: string;
}

export interface ParticipantEvent {
  eventKey: string;
  name?: string;
  quantity: number;
  consumed: number;
  redeemed: boolean;
  finalized?: boolean;
}

// Get current year key (e.g., "2025")
export function getYearKey() {
  return "2025"; // You can make this dynamic based on current date
}

// Upsert participant and seed events
export async function upsertParticipantAndSeedEvents(
  year: string,
  participantData: any,
  eventSeeds: Array<{ key: string; name: string; description?: string; allowedValue?: string; quantity?: number }>
) {
  const pid = String(participantData.ID ?? participantData.id ?? "").trim();
  if (!pid) return;

  const participantRef = doc(db, "years", year, "participants", pid);

  // Save participant data
  await setDoc(participantRef, participantData, { merge: true });

  // Seed events
  const eventsCol = collection(participantRef, "events");
  for (const seed of eventSeeds) {
    const eventRef = doc(eventsCol, seed.key);
    const eventSnap = await getDoc(eventRef);

    if (!eventSnap.exists()) {
      await setDoc(eventRef, {
        name: seed.name,
        description: seed.description || "",
        quantity: seed.quantity ?? 1,
        consumed: 0,
        redeemed: false,
      });
    }
  }
}

// Get event redemption stats for all events
export async function getEventRedemptionStats(year: string) {
  const stats: Record<string, { redeemedParticipants: number; redeemedAdults: number }> = {};
  
  const participantsRef = collection(db, "years", year, "participants");
  const participantsSnap = await getDocs(participantsRef);

  for (const participantDoc of participantsSnap.docs) {
    const eventsRef = collection(participantDoc.ref, "events");
    const eventsSnap = await getDocs(eventsRef);

    eventsSnap.forEach((eventDoc) => {
      const data = eventDoc.data();
      const eventKey = eventDoc.id;

      if (!stats[eventKey]) {
        stats[eventKey] = { redeemedParticipants: 0, redeemedAdults: 0 };
      }

      if (data.redeemed) {
        stats[eventKey].redeemedParticipants += 1;
        stats[eventKey].redeemedAdults += data.consumed || 0;
      }
    });
  }

  return stats;
}

// List all redeemed entries for a specific event
export async function listRedeemedForEvent(year: string, eventKey: string) {
  const entries: any[] = [];
  
  const participantsRef = collection(db, "years", year, "participants");
  const participantsSnap = await getDocs(participantsRef);

  for (const participantDoc of participantsSnap.docs) {
    const eventRef = doc(participantDoc.ref, "events", eventKey);
    const eventSnap = await getDoc(eventRef);

    if (eventSnap.exists() && eventSnap.data().redeemed) {
      entries.push({
        participantId: participantDoc.id,
        participantName: participantDoc.data().NAME || "לא ידוע",
        ...eventSnap.data(),
      });
    }
  }

  return entries;
}

// Set event redeemed status
export async function setEventRedeemed(
  year: string,
  participantId: string,
  eventKey: string,
  redeemed: boolean,
  consumed?: number
) {
  const eventRef = doc(db, "years", year, "participants", participantId, "events", eventKey);
  const updateData: any = { redeemed };
  
  if (consumed !== undefined) {
    updateData.consumed = consumed;
  }
  
  await updateDoc(eventRef, updateData);
}

// Get event totals (eligible and redeemed)
export async function getEventTotalsForEvent(year: string, eventKey: string) {
  let eligibleParticipants = 0;
  let eligibleAdults = 0;
  let redeemedParticipants = 0;
  let redeemedAdults = 0;

  const participantsRef = collection(db, "years", year, "participants");
  const participantsSnap = await getDocs(participantsRef);

  for (const participantDoc of participantsSnap.docs) {
    const eventRef = doc(participantDoc.ref, "events", eventKey);
    const eventSnap = await getDoc(eventRef);

    if (eventSnap.exists()) {
      const data = eventSnap.data();
      eligibleParticipants += 1;
      eligibleAdults += data.quantity || 0;

      if (data.redeemed) {
        redeemedParticipants += 1;
        redeemedAdults += data.consumed || 0;
      }
    }
  }

  return {
    eligibleParticipants,
    eligibleAdults,
    redeemedParticipants,
    redeemedAdults,
  };
}

// Clear redemption logs for participant
export async function clearRedemptionLogsForParticipant(year: string, participantId: string) {
  const eventsRef = collection(db, "years", year, "participants", participantId, "events");
  const eventsSnap = await getDocs(eventsRef);

  const batch = writeBatch(db);
  eventsSnap.forEach((eventDoc) => {
    batch.update(eventDoc.ref, {
      redeemed: false,
      consumed: 0,
    });
  });

  await batch.commit();
}

// Get/Set event schedule
export async function getEventSchedule(year: string, eventKey: string): Promise<EventSchedule | null> {
  const scheduleRef = doc(db, "years", year, "eventSchedules", eventKey);
  const scheduleSnap = await getDoc(scheduleRef);

  if (scheduleSnap.exists()) {
    return scheduleSnap.data() as EventSchedule;
  }

  return null;
}

export async function setEventSchedule(year: string, eventKey: string, schedule: EventSchedule) {
  const scheduleRef = doc(db, "years", year, "eventSchedules", eventKey);
  await setDoc(scheduleRef, schedule);
}

// Get event status for participant
export async function getEventStatusForParticipant(year: string, participantId: string, eventKey: string) {
  const eventRef = doc(db, "years", year, "participants", participantId, "events", eventKey);
  const eventSnap = await getDoc(eventRef);

  if (eventSnap.exists()) {
    return eventSnap.data();
  }

  return null;
}

// Search participants
export async function searchParticipants(year: string, searchTerm: string) {
  const results: Array<{ id: string; name?: string; hotel?: string; adults?: number }> = [];
  
  const participantsRef = collection(db, "years", year, "participants");
  const participantsSnap = await getDocs(participantsRef);

  const normalizedSearch = searchTerm.toLowerCase().trim();

  participantsSnap.forEach((doc) => {
    const data = doc.data();
    const name = String(data.NAME || "").toLowerCase();
    const id = doc.id.toLowerCase();
    const reservationNum = String(data.RESERVATION_NUM || "").toLowerCase();

    if (
      name.includes(normalizedSearch) ||
      id.includes(normalizedSearch) ||
      reservationNum.includes(normalizedSearch)
    ) {
      results.push({
        id: doc.id,
        name: data.NAME,
        hotel: data.HOTEL,
        adults: data.ADULTS,
      });
    }
  });

  return results;
}

// List events for participant
export async function listEventsForParticipant(year: string, participantId: string): Promise<ParticipantEvent[]> {
  const eventsRef = collection(db, "years", year, "participants", participantId, "events");
  const eventsSnap = await getDocs(eventsRef);

  return eventsSnap.docs.map((doc) => ({
    eventKey: doc.id,
    ...doc.data(),
  })) as ParticipantEvent[];
}

// Set event finalized
export async function setEventFinalized(year: string, participantId: string, eventKey: string, finalized: boolean) {
  const eventRef = doc(db, "years", year, "participants", participantId, "events", eventKey);
  await updateDoc(eventRef, { finalized });
}

// Set participant event quantity
export async function setParticipantEventQuantity(
  year: string,
  participantId: string,
  eventKey: string,
  quantity: number
) {
  const eventRef = doc(db, "years", year, "participants", participantId, "events", eventKey);
  await updateDoc(eventRef, { quantity });
}

// Remove event from participant
export async function removeEventFromParticipant(year: string, participantId: string, eventKey: string) {
  const eventRef = doc(db, "years", year, "participants", participantId, "events", eventKey);
  await deleteDoc(eventRef);
}

// Add event to participant
export async function addEventToParticipant(
  year: string,
  participantId: string,
  eventKey: string,
  eventName: string,
  quantity: number
) {
  const eventRef = doc(db, "years", year, "participants", participantId, "events", eventKey);
  await setDoc(eventRef, {
    name: eventName,
    quantity,
    consumed: 0,
    redeemed: false,
  });
}

// Delete participant
export async function deleteParticipant(year: string, participantId: string) {
  // First delete all events
  const eventsRef = collection(db, "years", year, "participants", participantId, "events");
  const eventsSnap = await getDocs(eventsRef);

  const batch = writeBatch(db);
  eventsSnap.forEach((doc) => {
    batch.delete(doc.ref);
  });

  // Then delete participant
  const participantRef = doc(db, "years", year, "participants", participantId);
  batch.delete(participantRef);

  await batch.commit();
}
