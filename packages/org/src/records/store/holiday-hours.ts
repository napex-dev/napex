// What a Holiday holds that its fields do not say: the names of the business hours it closes, which a setup record carries as JSON, and the time in its start date (case dates/133).

const MINUTES_PER_DAY = 1440;

export const HOLIDAY_HOURS = 'BusinessHours';

export const startWithTime = (day: number, minutes: number): number => day + minutes / MINUTES_PER_DAY;
