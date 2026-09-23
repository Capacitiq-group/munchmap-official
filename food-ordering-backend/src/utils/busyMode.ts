// "Busy mode" lets a restaurant temporarily stop taking new orders without
// going through full un-publish/re-verify — for a slammed kitchen, running
// low on stock, or closing early. Deliberately self-expiring: rather than
// running a scheduled job to flip isBusy back off, every read site just
// checks whether busyUntil has passed. A restaurant that set a 30-minute
// pause and never comes back to turn it off manually still auto-resumes on
// its own the moment someone next looks.

export type BusyMode = {
  isBusy?: boolean;
  busyUntil?: Date | string | null;
  message?: string;
};

export const isRestaurantCurrentlyBusy = (busyMode?: BusyMode | null): boolean => {
  if (!busyMode?.isBusy) return false;
  if (!busyMode.busyUntil) return true; // indefinite, until manually turned off
  return new Date(busyMode.busyUntil).getTime() > Date.now();
};
