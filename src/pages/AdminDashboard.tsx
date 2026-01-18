import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  getYearKey,
  getEventRedemptionStats,
  listRedeemedForEvent,
  setEventRedeemed,
  getEventTotalsForEvent,
  clearRedemptionLogsForParticipant,
  searchParticipants,
  listEventsForParticipant,
  setEventFinalized,
  setParticipantEventQuantity,
  removeEventFromParticipant,
  addEventToParticipant,
  deleteParticipant,
} from "@/services/participants";
import { eventColorMap } from "@/lib/eventColors";
import { X, Loader2 } from "lucide-react";
import SiteFooter from "@/components/SiteFooter";

const eventNameMap: Record<string, string> = {
  OPENING: "קוקטייל פתיחת הפסטיבל",
  RB1: "ארוחת ערב מיוחדת",
  TERRACE1: "שעה ים תיכונית",
  SOUPS: "קוקטייל חצות",
  COCKTAIL: "קוקטייל פתיחת התחרות המרכזית",
  TERRACE2: "שעה מתוקה",
  RB2: "ארוחת ברביקיו",
  TERRACE3: "שעה בלקנית",
  PRIZES: "טקס פרסים",
};



export default function AdminDashboard() {
  const [stats, setStats] = useState<Record<string, { redeemedParticipants: number; redeemedAdults: number }>>({});
  const [loading, setLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedTotals, setSelectedTotals] = useState<{
    eligibleParticipants: number;
    eligibleAdults: number;
    redeemedParticipants: number;
    redeemedAdults: number;
  } | null>(null);

  // Top tab: events vs participants
  const [activeTab, setActiveTab] = useState<"events" | "participants">("events");

  // Participant management state
  const [searchTerm, setSearchTerm] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<Array<{ id: string; name?: string; hotel?: string; adults?: number }>>([]);
  const [selectedPid, setSelectedPid] = useState<string | null>(null);
  const [participantRows, setParticipantRows] = useState<
    Array<{ eventKey: string; name?: string; quantity: number; consumed: number; redeemed: boolean; finalized?: boolean }>
  >([]);
  const [loadingParticipantRows, setLoadingParticipantRows] = useState(false);
  const [qtyEdits, setQtyEdits] = useState<Record<string, string>>({});
  const [savingQty, setSavingQty] = useState<Record<string, boolean>>({});

  // Add event dialog state
  const [showAddEventDialog, setShowAddEventDialog] = useState(false);
  const [selectedEventToAdd, setSelectedEventToAdd] = useState<string | null>(null);
  const [addEventQuantity, setAddEventQuantity] = useState("1");

  // Delete participant dialog state
  const [showDeleteParticipantDialog, setShowDeleteParticipantDialog] = useState(false);
  const [deletingParticipant, setDeletingParticipant] = useState(false);

  const orderedKeys = useMemo(
    () => ["OPENING", "RB1", "TERRACE1", "SOUPS", "COCKTAIL", "TERRACE2", "RB2", "TERRACE3", "PRIZES"],
    []
  );

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const agg = await getEventRedemptionStats(getYearKey());
        setStats(agg);
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshKey]);

  const handleEventClick = async (eventKey: string) => {
    setSelectedEvent(eventKey);
    setLoadingEntries(true);
    try {
      const [entryList, totals] = await Promise.all([
        listRedeemedForEvent(getYearKey(), eventKey),
        getEventTotalsForEvent(getYearKey(), eventKey),
      ]);
      setEntries(entryList);
      setSelectedTotals(totals);
    } finally {
      setLoadingEntries(false);
    }
  };

  const handleUncheckRedemption = async (participantId: string, eventKey: string) => {
    await setEventRedeemed(getYearKey(), participantId, eventKey, false, 0);
    setRefreshKey((k) => k + 1);
    if (selectedEvent) handleEventClick(selectedEvent);
  };

  const handleClearAllRedemptions = async (participantId: string) => {
    await clearRedemptionLogsForParticipant(getYearKey(), participantId);
    setRefreshKey((k) => k + 1);
    if (selectedEvent) handleEventClick(selectedEvent);
  };

  const handleSearchParticipants = async () => {
    if (!searchTerm.trim()) return;
    setSearching(true);
    try {
      const res = await searchParticipants(getYearKey(), searchTerm);
      setResults(res);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectParticipant = async (pid: string) => {
    setSelectedPid(pid);
    setLoadingParticipantRows(true);
    try {
      const events = await listEventsForParticipant(getYearKey(), pid);
      setParticipantRows(events);
    } finally {
      setLoadingParticipantRows(false);
    }
  };

  const handleToggleFinalized = async (eventKey: string, currentFinalized: boolean) => {
    if (!selectedPid) return;
    await setEventFinalized(getYearKey(), selectedPid, eventKey, !currentFinalized);
    handleSelectParticipant(selectedPid);
  };

  const handleSaveQuantity = async (eventKey: string) => {
    if (!selectedPid) return;
    const newQty = parseInt(qtyEdits[eventKey] || "0", 10);
    if (isNaN(newQty) || newQty < 0) return;
    setSavingQty((prev) => ({ ...prev, [eventKey]: true }));
    try {
      await setParticipantEventQuantity(getYearKey(), selectedPid, eventKey, newQty);
      handleSelectParticipant(selectedPid);
      setQtyEdits((prev) => {
        const copy = { ...prev };
        delete copy[eventKey];
        return copy;
      });
    } finally {
      setSavingQty((prev) => ({ ...prev, [eventKey]: false }));
    }
  };

  const handleRemoveEvent = async (eventKey: string) => {
    if (!selectedPid) return;
    await removeEventFromParticipant(getYearKey(), selectedPid, eventKey);
    handleSelectParticipant(selectedPid);
  };

  const handleAddEvent = async () => {
    if (!selectedPid || !selectedEventToAdd) return;
    const qty = parseInt(addEventQuantity, 10);
    if (isNaN(qty) || qty <= 0) return;
    await addEventToParticipant(getYearKey(), selectedPid, selectedEventToAdd, eventNameMap[selectedEventToAdd], qty);
    setShowAddEventDialog(false);
    setSelectedEventToAdd(null);
    setAddEventQuantity("1");
    handleSelectParticipant(selectedPid);
  };

  const handleDeleteParticipant = async () => {
    if (!selectedPid) return;
    setDeletingParticipant(true);
    try {
      await deleteParticipant(getYearKey(), selectedPid);
      setShowDeleteParticipantDialog(false);
      setSelectedPid(null);
      setParticipantRows([]);
      setResults((prev) => prev.filter((r) => r.id !== selectedPid));
    } finally {
      setDeletingParticipant(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="container mx-auto px-4 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-center">דשבורד ניהול - Red Sea Festival</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "events" | "participants")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="events">אירועים</TabsTrigger>
                <TabsTrigger value="participants">משתתפים</TabsTrigger>
              </TabsList>

              {/* Events Tab */}
              <TabsContent value="events" className="space-y-4">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {orderedKeys.map((eventKey) => {
                      const st = stats[eventKey] || { redeemedParticipants: 0, redeemedAdults: 0 };
                      return (
                        <Card
                          key={eventKey}
                          className={`cursor-pointer hover:shadow-lg transition-shadow ${eventColorMap[eventKey] || ""}`}
                          onClick={() => handleEventClick(eventKey)}
                        >
                          <CardHeader>
                            <CardTitle className="text-lg">{eventNameMap[eventKey]}</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="text-sm space-y-1">
                              <div>משתתפים שמימשו: {st.redeemedParticipants}</div>
                              <div>מבוגרים שמימשו: {st.redeemedAdults}</div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}

                {/* Event Details Modal */}
                {selectedEvent && (
                  <Card className="mt-4 border-2 border-bridge-blue">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle>{eventNameMap[selectedEvent]}</CardTitle>
                      <Button variant="ghost" size="icon" onClick={() => setSelectedEvent(null)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </CardHeader>
                    <CardContent>
                      {selectedTotals && (
                        <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <div className="font-semibold">משתתפים זכאים:</div>
                              <div className="text-2xl">{selectedTotals.eligibleParticipants}</div>
                            </div>
                            <div>
                              <div className="font-semibold">מבוגרים זכאים:</div>
                              <div className="text-2xl">{selectedTotals.eligibleAdults}</div>
                            </div>
                            <div>
                              <div className="font-semibold">משתתפים שמימשו:</div>
                              <div className="text-2xl text-green-600">{selectedTotals.redeemedParticipants}</div>
                            </div>
                            <div>
                              <div className="font-semibold">מבוגרים שמימשו:</div>
                              <div className="text-2xl text-green-600">{selectedTotals.redeemedAdults}</div>
                            </div>
                          </div>
                        </div>
                      )}

                      {loadingEntries ? (
                        <div className="flex justify-center py-4">
                          <Loader2 className="h-6 w-6 animate-spin" />
                        </div>
                      ) : entries.length === 0 ? (
                        <p className="text-center text-muted-foreground">אין רשומות מימוש עבור אירוע זה</p>
                      ) : (
                        <div className="space-y-2">
                          {entries.map((entry, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-white border rounded-lg">
                              <div>
                                <div className="font-medium">{entry.participantName}</div>
                                <div className="text-sm text-gray-600">
                                  ID: {entry.participantId} | מומש: {entry.consumed || 0}
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleUncheckRedemption(entry.participantId, selectedEvent)}
                                >
                                  ביטול מימוש
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleClearAllRedemptions(entry.participantId)}
                                >
                                  נקה הכל
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Participants Tab */}
              <TabsContent value="participants" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>חיפוש משתתפים</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="חפש לפי שם, ID או מס' הזמנה..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearchParticipants()}
                      />
                      <Button onClick={handleSearchParticipants} disabled={searching}>
                        {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : "חפש"}
                      </Button>
                    </div>

                    {results.length > 0 && (
                      <div className="space-y-2">
                        {results.map((r) => (
                          <Card
                            key={r.id}
                            className={`cursor-pointer hover:bg-blue-50 ${selectedPid === r.id ? "border-2 border-blue-500" : ""}`}
                            onClick={() => handleSelectParticipant(r.id)}
                          >
                            <CardContent className="p-3">
                              <div className="font-medium">{r.name || "לא ידוע"}</div>
                              <div className="text-sm text-gray-600">
                                ID: {r.id} | מלון: {r.hotel || "לא ידוע"} | מבוגרים: {r.adults || 0}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Selected Participant Details */}
                {selectedPid && (
                  <Card className="border-2 border-bridge-blue">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle>אירועים של משתתף: {selectedPid}</CardTitle>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setShowAddEventDialog(true)}>
                          הוסף אירוע
                        </Button>
                        <Button variant="destructive" onClick={() => setShowDeleteParticipantDialog(true)}>
                          מחק משתתף
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {loadingParticipantRows ? (
                        <div className="flex justify-center py-4">
                          <Loader2 className="h-6 w-6 animate-spin" />
                        </div>
                      ) : participantRows.length === 0 ? (
                        <p className="text-center text-muted-foreground">אין אירועים עבור משתתף זה</p>
                      ) : (
                        <div className="space-y-3">
                          {participantRows.map((row) => (
                            <div key={row.eventKey} className="p-4 bg-white border rounded-lg">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="font-semibold">{row.name || row.eventKey}</div>
                                  <div className="text-sm text-gray-600 space-y-1">
                                    <div>
                                      כמות:{" "}
                                      {qtyEdits[row.eventKey] !== undefined ? (
                                        <Input
                                          type="number"
                                          value={qtyEdits[row.eventKey]}
                                          onChange={(e) =>
                                            setQtyEdits((prev) => ({ ...prev, [row.eventKey]: e.target.value }))
                                          }
                                          className="inline-block w-20 h-8 text-sm"
                                        />
                                      ) : (
                                        <span
                                          className="cursor-pointer underline"
                                          onClick={() =>
                                            setQtyEdits((prev) => ({ ...prev, [row.eventKey]: String(row.quantity) }))
                                          }
                                        >
                                          {row.quantity}
                                        </span>
                                      )}
                                    </div>
                                    <div>מומש: {row.consumed}</div>
                                    <div>סטטוס: {row.redeemed ? "מומש ✓" : "לא מומש"}</div>
                                    <div>סופי: {row.finalized ? "כן" : "לא"}</div>
                                  </div>
                                </div>
                                <div className="flex flex-col gap-2">
                                  {qtyEdits[row.eventKey] !== undefined && (
                                    <Button
                                      size="sm"
                                      onClick={() => handleSaveQuantity(row.eventKey)}
                                      disabled={savingQty[row.eventKey]}
                                    >
                                      {savingQty[row.eventKey] ? <Loader2 className="h-3 w-3 animate-spin" /> : "שמור"}
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleToggleFinalized(row.eventKey, !!row.finalized)}
                                  >
                                    {row.finalized ? "בטל סופי" : "סמן סופי"}
                                  </Button>
                                  <Button size="sm" variant="destructive" onClick={() => handleRemoveEvent(row.eventKey)}>
                                    הסר
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Add Event Dialog */}
        <AlertDialog open={showAddEventDialog} onOpenChange={setShowAddEventDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>הוסף אירוע למשתתף</AlertDialogTitle>
              <AlertDialogDescription>בחר אירוע וכמות להוספה</AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-4">
              <select
                className="w-full p-2 border rounded-md"
                value={selectedEventToAdd || ""}
                onChange={(e) => setSelectedEventToAdd(e.target.value)}
              >
                <option value="">בחר אירוע...</option>
                {orderedKeys.map((key) => (
                  <option key={key} value={key}>
                    {eventNameMap[key]}
                  </option>
                ))}
              </select>
              <Input
                type="number"
                placeholder="כמות"
                value={addEventQuantity}
                onChange={(e) => setAddEventQuantity(e.target.value)}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>ביטול</AlertDialogCancel>
              <AlertDialogAction onClick={handleAddEvent}>הוסף</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Participant Dialog */}
        <AlertDialog open={showDeleteParticipantDialog} onOpenChange={setShowDeleteParticipantDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>האם אתה בטוח?</AlertDialogTitle>
              <AlertDialogDescription>
                פעולה זו תמחק את המשתתף {selectedPid} וכל האירועים שלו. לא ניתן לבטל פעולה זו.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>ביטול</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteParticipant} disabled={deletingParticipant}>
                {deletingParticipant ? <Loader2 className="h-4 w-4 animate-spin" /> : "מחק"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <SiteFooter />
      </div>
    </div>
  );
}
