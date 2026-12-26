// A standalone preview of the office with made-up data, for working on
// sceneries without bb: build with `npm run preview`, then open
// preview/index.html?scenery=neon&w=1000&h=711&hour=14 in a browser.
//
// Query: scenery, w, h (CSS px of the office), hour, weather, event, gag,
// season, news (mix, feed: other TV headlines), labels=1, catalog=1 (every
// sprite, classic next to the scenery's), actor (an AT Protocol handle: you
// as that rpg.actor character), crew (mutuals or generic: who plays the threads),
// cast (a number: that many characters from the registry stand in as mutuals).
import "../app.css";
import { createRoot } from "react-dom/client";
import { OfficeView } from "../office/OfficeView.tsx";
import { showCatalog } from "./catalog.ts";
import type { Party } from "../contract.ts";
import { fetchAtmochiPet, fetchAtmochiSprite, fetchItems, fetchMutualActors, fetchProfile, fetchSprite, fetchSpriteActors, normalizeIdentifier, resolveDid, type Fetcher } from "../office/rpg/atproto.ts";
import { setParty, setSheetLoader } from "../office/rpg/party.ts";
import { setOfficePet, setPetLoader } from "../office/rpg/pet.ts";

const q = new URLSearchParams(location.search);
const key = "preview";

// `hour` sets the clock as well (the TV, tooltips, lunch), not only the light.
if (q.has("hour")) {
  const RealDate = Date;
  const h = Number(q.get("hour"));
  const target = new RealDate();
  target.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0);
  const offset = target.getTime() - RealDate.now();
  class ShiftedDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(RealDate.now() + offset);
      else super(...(args as [number]));
    }
    static override now(): number {
      return RealDate.now() + offset;
    }
  }
  globalThis.Date = ShiftedDate as DateConstructor;
}
const debug: Record<string, unknown> = { sample: true, expose: true };
if (q.has("hour")) debug.hour = Number(q.get("hour"));
for (const k of ["weather", "event", "gag", "season", "scenery", "news", "guide"]) if (q.has(k)) debug[k] = q.get(k);
localStorage.setItem(`${key}:debug`, JSON.stringify(debug));
localStorage.setItem(`${key}:labels`, JSON.stringify({ on: q.get("labels") === "1" }));
localStorage.setItem(`${key}:sound`, JSON.stringify({ on: false, volume: 0, ambient: false }));

const stage = document.getElementById("stage")!;
if (q.get("catalog") === "1") {
  showCatalog(stage, q.get("scenery") ?? "classic");
} else {
  const w = Number(q.get("w") ?? 1000);
  const h = Number(q.get("h") ?? 711);
  stage.style.width = `${w}px`;
  stage.style.height = `${h}px`;
  const noop = () => undefined;
  // The party, read straight from the network here (in bb the plugin's server does it).
  const fetcher: Fetcher = (url, init) => fetch(url, { signal: init?.signal });
  setSheetLoader((did) => fetchSprite(fetcher, did));
  setPetLoader((did, cid) => fetchAtmochiSprite(fetcher, did, cid));
  const root = createRoot(stage);
  const loadParty = async (handle: string, crew: Party["crew"]): Promise<Party> => {
    const id = normalizeIdentifier(handle);
    const did = id ? await resolveDid(fetcher, id) : null;
    if (!did) return { handle, crew, you: null, mutuals: [], pet: null, error: handle ? `Couldn't find @${handle}.` : null };
    const [profile, sprite, items, mutuals] = await Promise.all([fetchProfile(fetcher, did), fetchSprite(fetcher, did).catch(() => null), fetchItems(fetcher, did).catch(() => []), fetchMutualActors(fetcher, did).catch(() => [])]);
    const pet = await fetchAtmochiPet(fetcher, did, profile.handle).catch(() => null);
    // For trying a full hall without the mutuals: any characters from the registry.
    const n = Number(q.get("cast") ?? 0);
    if (n > 0) {
      const all = [...(await fetchSpriteActors(fetcher))].filter((d) => d !== did);
      const step = Math.max(1, Math.floor(all.length / n));
      const picks = Array.from({ length: Math.min(n, all.length) }, (_, i) => all[(i * step + 3) % all.length]!);
      mutuals.splice(0, mutuals.length, ...picks.map((d, i) => ({ did: d, handle: `adventurer-${i + 1}.example`, displayName: `Adventurer ${i + 1}` })));
    }
    return { handle, crew, you: { ...profile, hasSprite: sprite !== null, items }, mutuals, pet, error: sprite ? null : `@${profile.handle} has no rpg.actor sprite yet.` };
  };
  const show = (party: Party | null) => {
    if (party) {
      setParty(party.you?.hasSprite ? party.you.did : null, party.crew === "mutuals" ? party.mutuals : []);
      setOfficePet(party.pet ?? null);
    }
    (window as unknown as { __party?: Party | null }).__party = party;
    render(party);
  };
  const onParty = (handle: string, crew: Party["crew"]) => loadParty(handle, crew).then(show);
  const render = (party: Party | null) =>
  root.render(
    <OfficeView
      party={party}
      onParty={onParty}
      storageKey={key}
      threads={[]}
      loading={false}
      usage={null}
      usageLoading={false}
      news={[]}
      newsSource=""
      newsEnabled={false}
      inbox={{ enabled: false, available: false, sources: [], items: [] }}
      weather={null}
      onRecap={async () => null}
      onOpenThread={noop}
      onNewThread={noop}
      onOpenUrl={noop}
      onRefreshUsage={noop}
      buddyOn={false}
      onBuddy={noop}
    />,
  );
  render(null);
  const crew = q.get("crew") === "generic" ? "generic" : "mutuals";
  if (q.has("actor")) void onParty(q.get("actor")!, crew).catch(() => show({ handle: q.get("actor")!, crew, you: null, mutuals: [], error: "Couldn't reach the network." }));
  else show({ handle: "", crew, you: null, mutuals: [], error: null });
}
