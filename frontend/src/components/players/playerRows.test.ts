import { describe, expect, it } from "vitest";
import type { DraftPick, LeagueSettings, PlayerSummary } from "../../api/types";
import {
  buildPlayerRows,
  filterRows,
  flexPositions,
  ownersByPlayer,
  PLAYOFF_SORT,
  type PlayerFilters,
  type SeasonStatsRow,
  showsPlayoffs,
  sortOptions,
  sortRows,
  statLine,
} from "./playerRows";

const player = (id: number, name: string, position: string, teamAbv = "BUF"): PlayerSummary => ({
  id,
  name,
  position,
  teamAbv,
});
const stat = (playerId: number, fantasyPoints: number | null, extra = {}): SeasonStatsRow => ({
  playerId,
  fantasyPoints,
  ...extra,
});

const pool = [
  player(1, "Josh Allen", "QB"),
  player(2, "Puka Nacua", "WR", "LAR"),
  player(3, "James Cook", "RB"),
  player(4, "Tyler Bass", "K"),
];
const stats = [
  stat(1, 318.4, { passingYards: 4306, passingTouchdowns: 31, passingInterceptions: 11 }),
  stat(2, 291, { receivingReceptions: 129, receivingYards: 1715, receivingTouchdowns: 10 }),
  stat(4, 148, { kickingFgMade: 31, kickingFgMissed: 4, kickingXpMade: 38, kickingXpMissed: 1 }),
];
const rows = buildPlayerRows(pool, stats);
const none: PlayerFilters = {
  search: "",
  position: null,
  nflTeam: null,
  fantasyTeamId: null,
  availability: "all",
};
const pick = (playerId: number, teamId: number): DraftPick =>
  ({ playerId, teamId, numberRound: 1, numberPickInRound: 3 }) as DraftPick;

describe("statLine", () => {
  it("reads the regular season for each position", () => {
    expect(statLine("QB", stats[0])).toBe("4,306 yds, 31 TD, 11 INT");
    expect(statLine("WR", stats[1])).toBe("129 rec, 1,715 yds, 10 TD");
    expect(statLine("K", stats[2])).toBe("31/35 FG, 38/39 XP");
    expect(statLine("RB", stat(3, 1, { rushingYards: 1009, rushingTouchdowns: 16 }))).toBe(
      "1,009 rush yds, 16 TD",
    );
  });

  it("reads a defense's turnovers, scores and points allowed", () => {
    const dst = stat(5, 1, {
      dstSacks: 44,
      dstInterceptions: 14,
      dstFumblesRecovered: 8,
      dstDefTd: 2,
      dstPointsAllowed: 310,
    });
    expect(statLine("DST", dst)).toBe("44 sacks, 14 INT, 8 FR, 2 TD, 310 pts allowed");
  });

  it("gives a running back his receiving and a quarterback his rushing", () => {
    const rb = stat(3, 1, {
      rushingYards: 1009,
      rushingTouchdowns: 16,
      receivingReceptions: 50,
      receivingYards: 400,
      receivingTouchdowns: 3,
    });
    expect(statLine("RB", rb)).toBe("1,009 rush yds, 16 TD · 50 rec, 400 yds, 3 TD");
    const qb = stat(4, 1, {
      passingYards: 4306,
      passingTouchdowns: 31,
      passingInterceptions: 11,
      rushingYards: 531,
      rushingTouchdowns: 12,
    });
    expect(statLine("QB", qb)).toBe("4,306 yds, 31 TD, 11 INT · 531 rush yds, 12 rush TD");
  });

  it("says so when a player has no regular season stats", () => {
    expect(statLine("RB", undefined)).toBe("No regular season stats");
  });
});

describe("buildPlayerRows", () => {
  it("reads the upstream's DEF as DST so the position filters match", () => {
    const built = buildPlayerRows(
      [player(20, "Harrison Butker", "K"), player(21, "Bills", "DEF")],
      [],
    );
    expect(built.map((row) => row.position)).toEqual(["K", "DST"]);
    expect(filterRows(built, { ...none, position: "K" }, new Map(), null)).toHaveLength(1);
  });

  it("lists the pool, with a missing stat row unscored", () => {
    expect(rows.map((row) => [row.name, row.points])).toEqual([
      ["Josh Allen", 318.4],
      ["Puka Nacua", 291],
      ["James Cook", null],
      ["Tyler Bass", 148],
    ]);
  });

  it("falls back to everyone with a stat row before the playoff field is set", () => {
    const fromStats = buildPlayerRows(
      [],
      [{ ...stats[0], player: pool[0] } as SeasonStatsRow, stat(9, 1)],
    );
    expect(fromStats.map((row) => row.name)).toEqual(["Josh Allen"]);
  });
});

describe("filterRows", () => {
  const owners = ownersByPlayer([pick(2, 20)], () => "Kyle's Kings");

  it("filters by search, position and NFL team", () => {
    expect(filterRows(rows, { ...none, search: "cook" }, owners, null)).toHaveLength(1);
    expect(filterRows(rows, { ...none, position: "K" }, owners, null)).toHaveLength(1);
    expect(filterRows(rows, { ...none, nflTeam: "LAR" }, owners, null)[0]?.name).toBe("Puka Nacua");
  });

  it("FLEX takes the flex positions of the league", () => {
    const flex = ["RB", "WR", "TE"];
    expect(
      filterRows(rows, { ...none, position: "FLEX" }, owners, flex).map((row) => row.name),
    ).toEqual(["Puka Nacua", "James Cook"]);
  });

  it("splits drafted from available and filters by owner", () => {
    expect(
      filterRows(rows, { ...none, availability: "drafted" }, owners, null).map((row) => row.id),
    ).toEqual([2]);
    expect(filterRows(rows, { ...none, availability: "available" }, owners, null)).toHaveLength(3);
    expect(filterRows(rows, { ...none, fantasyTeamId: 20 }, owners, null)).toHaveLength(1);
    expect(filterRows(rows, { ...none, fantasyTeamId: 99 }, owners, null)).toHaveLength(0);
  });
});

describe("sortRows", () => {
  it("puts the highest points first and unscored players last", () => {
    expect(sortRows(rows, "points").map((row) => row.name)).toEqual([
      "Josh Allen",
      "Puka Nacua",
      "Tyler Bass",
      "James Cook",
    ]);
  });

  it("sorts by name and by a stat", () => {
    expect(sortRows(rows, "name")[0]?.name).toBe("James Cook");
    expect(sortRows(rows, "receivingYards")[0]?.name).toBe("Puka Nacua");
  });
});

describe("playoff points", () => {
  const playoffRows = buildPlayerRows(pool, stats, [
    { playerId: 3, points: 31.5, statLine: "22 rush yds, 2 TD", games: 2 },
    { playerId: 2, points: 12, statLine: "6 rec, 80 yds, 0 TD", games: 1 },
  ]);

  it("sorts by playoff points, players without a playoff line last", () => {
    expect(sortRows(playoffRows, PLAYOFF_SORT).map((row) => row.name)).toEqual([
      "James Cook",
      "Puka Nacua",
      "Josh Allen",
      "Tyler Bass",
    ]);
    expect(playoffRows.find((row) => row.id === 1)?.playoffLine).toBe("No playoff stats");
  });

  it("leads with Playoff pts once the playoffs started, and shows them by name too", () => {
    expect(sortOptions(null, 2025, true).map((option) => option.label)).toEqual([
      "Playoff pts",
      "2025 pts",
      "Name",
    ]);
    expect(showsPlayoffs(PLAYOFF_SORT, true)).toBe(true);
    expect(showsPlayoffs("name", true)).toBe(true);
    expect(showsPlayoffs("name", false)).toBe(false);
    expect(showsPlayoffs("points", true)).toBe(false);
  });
});

describe("sortOptions and flexPositions", () => {
  it("offers the stats of the selected position", () => {
    expect(sortOptions(null, 2025).map((option) => option.label)).toEqual(["2025 pts", "Name"]);
    expect(sortOptions("QB", 2025).map((option) => option.key)).toContain("passingYards");
  });

  it("is null when the league has no flex slot, and adds QB for a superflex", () => {
    const settings = (extra: Record<string, number>) =>
      ({ id: 1, seasonId: 1, rosterNumFlexWrRbTe: 0, ...extra }) as LeagueSettings;
    expect(flexPositions(settings({}))).toBeNull();
    expect(flexPositions(settings({ rosterNumFlexWrRbTe: 1 }))).toEqual(["RB", "WR", "TE"]);
    expect(flexPositions(settings({ rosterNumFlexQbWrRbTe: 1 }))).toContain("QB");
  });
});
