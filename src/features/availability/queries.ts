import { createClient } from '@/lib/supabase/browser';
import { MAX_SLOTS_IN_WINDOW } from '@/lib/time/slot-window';
import type { Json } from '@/types/database.types';

import { toAvailabilityUserMessage } from './error-messages';
import type { SaveRange } from './schemas';

export type TemplateRange = {
  dayOfWeek: number;
  start: string;
  end: string;
};

export type AvailabilityTemplate = {
  timeZone: string | null;
  ranges: TemplateRange[];
};

export type AvailabilitySlot = {
  id: string;
  startUtc: string;
  endUtc: string;
  isBooked: boolean;
};

function wallClock(value: string): string {
  return value.slice(0, 5);
}

export async function fetchAvailabilityTemplate(userId: string): Promise<AvailabilityTemplate> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('availability_templates')
    .select('day_of_week, local_start_time, local_end_time, timezone')
    .eq('tutor_id', userId)
    .order('day_of_week', { ascending: true })
    .order('local_start_time', { ascending: true })
    .limit(MAX_SLOTS_IN_WINDOW);

  if (error) throw new Error(toAvailabilityUserMessage(error.message));

  return {
    timeZone: data[0]?.timezone ?? null,
    ranges: data.map((row) => ({
      dayOfWeek: row.day_of_week,
      start: wallClock(row.local_start_time),
      end: wallClock(row.local_end_time),
    })),
  };
}

export async function fetchOwnSlots(
  userId: string,
  window: { startIso: string; endIso: string },
): Promise<AvailabilitySlot[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('availability_slots')
    .select('id, start_utc, end_utc, is_booked')
    .eq('tutor_id', userId)
    .gt('start_utc', window.startIso)
    .lt('start_utc', window.endIso)
    .order('start_utc', { ascending: true })
    .limit(MAX_SLOTS_IN_WINDOW);

  if (error) throw new Error(toAvailabilityUserMessage(error.message));

  return data.map((row) => ({
    id: row.id,
    startUtc: row.start_utc,
    endUtc: row.end_utc,
    isBooked: row.is_booked,
  }));
}

export async function saveAvailability(
  timeZone: string,
  ranges: readonly SaveRange[],
): Promise<number> {
  const supabase = createClient();
  const payload: Json = ranges.map((range) => ({
    day_of_week: range.day_of_week,
    start: range.start,
    end: range.end,
  }));
  const { data, error } = await supabase.rpc('save_availability', {
    p_timezone: timeZone.trim(),
    p_ranges: payload,
  });
  if (error) throw new Error(toAvailabilityUserMessage(error.message));
  if (typeof data !== 'number') {
    throw new Error(toAvailabilityUserMessage(''));
  }
  return data;
}
