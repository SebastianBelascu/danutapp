import { formatInTimeZone } from "date-fns-tz";

export const ROMANIA_TIMEZONE = "Europe/Bucharest";
export const PREDICTION_DEADLINE_HOURS = 1;

export function predictionDeadline(kickoffUtc: Date) {
  return new Date(
    kickoffUtc.getTime() - PREDICTION_DEADLINE_HOURS * 60 * 60 * 1000,
  );
}

export function isPredictionOpen(deadlineUtc: Date, now = new Date()) {
  return now.getTime() < deadlineUtc.getTime();
}

export function formatRomaniaDate(
  date: Date,
  pattern = "dd MMM yyyy, HH:mm",
) {
  return formatInTimeZone(date, ROMANIA_TIMEZONE, pattern);
}
