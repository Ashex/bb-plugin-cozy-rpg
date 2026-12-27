// RPC contract shared by server.ts and the app (the app imports types only).
import { defineRpcContract } from "@get-bb/plugin-sdk";
import { z } from "zod";
import { PET_DAYS } from "./office/rpg/petDay.ts";

export const usageWindowSchema = z.object({
  label: z.string(),
  usedPercent: z.number(),
  resetsAt: z.string().nullable(),
  usedCents: z.number().nullable(),
  limitCents: z.number().nullable(),
});

export const usageCardSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** Every enabled provider this quota is shared by. */
  providers: z.array(z.string()),
  plan: z.string().nullable(),
  status: z.enum(["ok", "signed-out", "error"]),
  message: z.string().nullable(),
  windows: z.array(usageWindowSchema),
});
export type UsageCard = z.infer<typeof usageCardSchema>;
export type UsageWindow = z.infer<typeof usageWindowSchema>;

/** What a usage source answers about one of its resources (`provider-usage.v1.getResource`). */
export const usageMeasurementSchema = z.looseObject({
  /** What tells the source's accounts apart; null when it names none. */
  accountKey: z.string().nullish(),
  usage: z.looseObject({
    status: z.string(),
    planLabel: z.string().nullish(),
    message: z.string().nullish(),
    windows: z
      .array(
        z.looseObject({
          label: z.string(),
          usedPercent: z.number(),
          resetsAt: z.string().nullish(),
          cost: z.looseObject({ usedUsdCents: z.number(), limitUsdCents: z.number() }).nullish(),
        }),
      )
      .optional(),
  }),
});
export type UsageMeasurement = z.infer<typeof usageMeasurementSchema>;

export const storySchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  /** The link's site, e.g. "github.com"; empty for discussions on the source itself (Ask HN, DEV posts). */
  site: z.string(),
  /** Points and comments where the source counts them (Hacker News, Lobsters, DEV); null for feeds. */
  score: z.number().nullable(),
  comments: z.number().nullable(),
  by: z.string(),
  /** Where it's from, as the TV names it ("HN", "Verge", a custom feed's title). */
  source: z.string(),
  /** When it was published (ms), if known. */
  at: z.number().nullable(),
});
export type Story = z.infer<typeof storySchema>;

export const inboxItemSchema = z.object({
  id: z.string(),
  source: z.string(),
  title: z.string(),
  context: z.string(),
  author: z.string().nullable(),
  updatedAt: z.string(),
  url: z.string(),
  unread: z.boolean(),
});
export type InboxItem = z.infer<typeof inboxItemSchema>;

export const interactionKindSchema = z.enum(["question", "plan", "approval"]);

/** The weather outside, simplified for the office windows. */
export const weatherKindSchema = z.enum(["clear", "partly", "cloudy", "fog", "drizzle", "rain", "snow", "storm"]);
export type WeatherKind = z.infer<typeof weatherKindSchema>;

export const weatherSchema = z.object({
  enabled: z.boolean(),
  /** Where the weather is for, e.g. "Basel". */
  place: z.string().nullable(),
  kind: weatherKindSchema.nullable(),
  tempC: z.number().nullable(),
  isDay: z.boolean().nullable(),
  updatedAt: z.number(),
});
export type Weather = z.infer<typeof weatherSchema>;

/** Who plays your threads: the office's own figures, or your mutuals' rpg.actor characters. */
export const crewModeSchema = z.enum(["generic", "mutuals"]);
export type CrewMode = z.infer<typeof crewModeSchema>;

/** Which weekday is "Bring your pet to work day" (or "off"). */
export const petDaySchema = z.enum(PET_DAYS);
export type PetDaySetting = z.infer<typeof petDaySchema>;

export const partyMemberSchema = z.object({
  did: z.string(),
  handle: z.string(),
  displayName: z.string(),
});
export type PartyMemberInfo = z.infer<typeof partyMemberSchema>;

/** Your atmochi.pet companion, read from `dev.arigonzalez.atmochi.pet` (rkey `self`). */
export const petSchema = z.object({
  did: z.string(),
  handle: z.string(),
  name: z.string(),
  form: z.string(),
  color: z.string().nullable(),
  spriteCid: z.string().nullable(),
  /** Milliseconds per walk animation frame (clamped 50..2000). */
  animationSpeed: z.number(),
});
export type PartyPet = z.infer<typeof petSchema>;

export const partySchema = z.object({
  /** The handle (or DID) in the settings; empty when none is set. */
  handle: z.string(),
  crew: crewModeSchema,
  /** Your character, once the handle resolves. */
  you: partyMemberSchema
    .extend({
      hasSprite: z.boolean(),
    })
    .nullable(),
  /** Mutuals with an rpg.actor sprite (listed whatever `crew` says, so the settings can count them). */
  mutuals: z.array(partyMemberSchema),
  /** Your atmochi.pet companion, if the handle's repo has one. */
  pet: petSchema.nullable().optional(),
  /** What went wrong, in words for the settings ("No such handle"). */
  error: z.string().nullable(),
  /** Which weekday is "Bring your pet to work day" (defaults to Friday). */
  petDay: petDaySchema,
  /** Server-anchored sprite rotation epoch (increments every 18 hours). */
  rotationEpoch: z.number().int().nonnegative(),
  /** Epoch ms when the last mutuals rotation happened. */
  rotatedAt: z.number(),
});
export type Party = z.infer<typeof partySchema>;

export const rpcContract = defineRpcContract({
  party: {
    input: z.object({ force: z.boolean() }),
    output: partySchema,
  },
  setParty: {
    input: z.object({ handle: z.string().max(300), crew: crewModeSchema, petDay: petDaySchema.optional() }),
    output: partySchema,
  },
  /**
   * Batch-lookup atmochi.pet records for cast mutuals (used on Bring Your Pet to Work Day):
   * a pet, or null for an account with no record. A DID whose read failed is left out.
   */
  mutualPets: {
    input: z.object({ dids: z.array(z.string().max(300)).max(60) }),
    output: z.object({ pets: z.record(z.string(), petSchema.nullable()) }),
  },
  /** Someone's rpg.actor walk sheet (a PNG, base64), read without signing in; null when they have none. */
  sprite: {
    input: z.object({ did: z.string().max(300) }),
    output: z.object({ png: z.string().nullable() }),
  },
  /** An atmochi.pet walk sheet (a PNG, base64), read without signing in; null when unavailable. */
  petSprite: {
    input: z.object({ did: z.string().max(300), cid: z.string().max(200) }),
    output: z.object({ png: z.string().nullable() }),
  },
  threadInfo: {
    input: z.object({
      threadIds: z.array(z.string()).max(300),
      pendingIds: z.array(z.string()).max(100),
    }),
    output: z.object({
      models: z.record(z.string(), z.string()),
      interactions: z.record(z.string(), interactionKindSchema),
    }),
  },
  setBuddy: {
    input: z.object({ on: z.boolean() }),
    output: z.object({ ok: z.boolean() }),
  },
  usage: {
    input: z.object({ force: z.boolean() }),
    output: z.object({ cards: z.array(usageCardSchema), updatedAt: z.number() }),
  },
  news: {
    input: z.null(),
    output: z.object({
      enabled: z.boolean(),
      /** The TV's name for the picked source ("HN", "Mix", a custom feed's title). */
      source: z.string(),
      stories: z.array(storySchema),
      updatedAt: z.number(),
    }),
  },
  weather: {
    input: z.null(),
    output: weatherSchema,
  },
  recap: {
    input: z.object({ threadIds: z.array(z.string()).max(6) }),
    output: z.object({ enabled: z.boolean(), recaps: z.record(z.string(), z.string()) }),
  },
  inbox: {
    input: z.null(),
    output: z.object({
      enabled: z.boolean(),
      available: z.boolean(),
      sources: z.array(z.string()),
      items: z.array(inboxItemSchema),
    }),
  },
});

export type RpcContract = typeof rpcContract;
