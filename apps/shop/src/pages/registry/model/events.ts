import { Baby, Cake, Heart, House, type LucideIcon } from "lucide-react";
import type { RegistryEvent } from "@/entities/registry";

/** Icon of each occasion. */
export const EVENT_ICONS: Record<RegistryEvent, LucideIcon> = {
  wedding: Heart,
  baby: Baby,
  birthday: Cake,
  housewarming: House,
};

/** A YYYY-MM-DD event date as a local calendar day (noon, so time zones never shift it). */
export const eventDay = (value: string) => new Date(`${value}T12:00:00`);
