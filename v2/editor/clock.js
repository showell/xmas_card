// The two clocks: story seconds (the events') and movie seconds (the
// screen's). A hold slows or stops the story while the movie plays on; a
// skip jumps the story ahead at a cut. Both are anchored to events and to
// the marks their laws publish, never to written seconds:
//
//   { with: "1.5", plus: 0, for: 1.6, rate: 0.5, cam: { push: 0.06 } }   // a hold
//   { after: "1.23", for: 0.9, rate: 0 }                                 // from an event's end
//   { with: "5.1", skipTo: { with: "5.3" } }                             // a skip, its length computed
//
// `for` is movie seconds; `rate` is the story's speed meanwhile (0 holds it
// still). clockAt, movieAt and shownAt are the old card's (script.js),
// ported to take the resolved holds as an argument.
"use strict";

const Clock = (() => {
  // `optional` names the group a hold goes with (the blame gag's holds go
  // when it is cut); `Clock.kept(holds, cut)` drops those.
  const FIELDS = ["with", "after", "plus", "for", "rate", "cam", "skipTo", "why", "optional"];
  const kept = (holds, cut = []) => holds.filter((h) => !(h.optional && cut.includes(h.optional)));

  // The holds with their anchors resolved to story seconds, sorted by `at`:
  // each { at, for, rate, cam, why, anchor } or { at, skip, why, anchor }.
  function resolve(holds, solved) {
    const out = holds.map((h) => {
      for (const k of Object.keys(h)) if (!FIELDS.includes(k)) throw new Error(`a hold has an unknown field "${k}"`);
      const anchor = { ...h };
      if (h.plus != null && !(h.plus >= 0)) throw new Error(`the hold at ${describe(h)} has plus ${h.plus}: it must not be negative`);
      const at = Events.timeAt(solved, h);
      if (h.skipTo) {
        const to = Events.timeAt(solved, h.skipTo);
        if (!(to > at)) throw new Error(`a skip at ${describe(h)} goes to ${to.toFixed(3)}, not later than ${at.toFixed(3)}`);
        return { at, skip: to - at, why: h.why, anchor };
      }
      if (!(h.for > 0)) throw new Error(`the hold at ${describe(h)} has no length (for: ${h.for})`);
      if (typeof h.rate !== "number") throw new Error(`the hold at ${describe(h)} has no rate: write rate: 0 to hold the story still`);
      const rate = h.rate;
      if (rate < 0 || rate >= 1) throw new Error(`the hold at ${describe(h)} has rate ${rate}: it must be at least 0 and under 1`);
      return { at, for: h.for, rate, cam: h.cam || null, why: h.why, anchor };
    });
    return out.sort((a, b) => a.at - b.at);
  }

  // A hold's anchor in words, for messages.
  const describe = (h) => `${"after" in h ? "the end of " + h.after : h.with}${h.plus ? " +" + h.plus : ""}`;

  // The clocks over resolved, sorted holds.
  function make(holds) {
    for (let i = 1; i < holds.length; i++) if (holds[i].at < holds[i - 1].at) throw new Error("the holds aren't sorted by story second");
    const bad = overlaps(holds);
    if (bad.length) throw new Error(`the hold at ${describe(bad[0].b.anchor)} starts inside the hold at ${describe(bad[0].a.anchor)}`);

    // The story's clock at movie second m: { story }, and inside a hold also
    // `hold` and `u` (0..1 through it).
    function clockAt(m) {
      let ahead = 0;
      for (const h of holds) {
        const at = h.at + ahead, r = h.rate || 0;
        if (m < at) break;
        if (h.skip) { ahead -= h.skip; continue; }
        if (m < at + h.for) return { story: h.at + (m - at) * r, hold: h, u: (m - at) / h.for };
        ahead += h.for * (1 - r);
      }
      return { story: m - ahead };
    }

    // The movie second story second `story` plays at (after a hold that
    // holds it still).
    function movieAt(story) {
      let ahead = 0;
      for (const h of holds) {
        const r = h.rate || 0;
        if (story < h.at) break;
        if (h.skip) { if (story < h.at + h.skip) return h.at + ahead; ahead -= h.skip; continue; }
        if (story < h.at + r * h.for) return h.at + ahead + (story - h.at) / r;
        ahead += h.for * (1 - r);
      }
      return story + ahead;
    }

    // The first movie second whose story second is `story` or later: where
    // a shot or a beat starting at `story` first shows. Unlike movieAt it
    // counts a hold that holds `story` still from the hold's start.
    function shownAt(story) {
      let ahead = 0;
      for (const h of holds) {
        const at = h.at + ahead, r = h.rate || 0;
        if (story <= h.at) return story + ahead;
        if (h.skip) { if (story < h.at + h.skip) return at; ahead -= h.skip; continue; }
        if (r > 0 && story <= h.at + r * h.for) return at + (story - h.at) / r;
        ahead += h.for * (1 - r);
      }
      return story + ahead;
    }

    return { holds, clockAt, movieAt, shownAt };
  }

  // The overlaps among resolved holds: a hold's story stretch (at to at +
  // rate x for, or a skip's at to at + skip) must end before the next
  // hold's at; two holds at one story second overlap. Each { a, b }.
  function overlaps(holds) {
    const out = [];
    for (let i = 1; i < holds.length; i++) {
      const p = holds[i - 1], q = holds[i], stretchEnd = p.skip ? p.at + p.skip : p.at + p.rate * p.for;
      if (q.at < stretchEnd || q.at === p.at) out.push({ a: p, b: q });
    }
    return out;
  }

  return { resolve, make, overlaps, describe, kept };
})();
