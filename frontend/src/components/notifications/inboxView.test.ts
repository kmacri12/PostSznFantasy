import { describe, expect, it } from "vitest";
import type { InboxItem } from "../../api/types";
import { describeNotification } from "./inboxView";

const item = (kind: string, payload: InboxItem["payload"] = { seasonId: 9 }): InboxItem => ({
  id: 1,
  kind,
  leagueId: 3,
  leagueName: "Family League",
  payload,
  createdAt: "2027-01-09T12:00:00Z",
  read: false,
});

describe("describeNotification", () => {
  it("links draft notifications to the draft room, as their pushes do", () => {
    for (const kind of [
      "draft_turn",
      "draft_lobby",
      "draft_started",
      "draft_soon",
      "draft_scheduled",
    ]) {
      expect(describeNotification(item(kind)).path).toBe("/leagues/3/draft");
    }
    expect(describeNotification(item("draft_turn"))).toMatchObject({
      title: "You're on the clock",
      body: "It's your turn to pick!",
    });
  });

  it("links lineup notifications to the team and names the round", () => {
    const payload = { seasonId: 9, teamId: 12, round: 2 };
    expect(describeNotification(item("lineup_lock", payload))).toEqual({
      title: "Lineup locks in about an hour",
      body: "You have an empty Divisional starter slot in Family League.",
      path: "/leagues/3/teams/12",
    });
    expect(describeNotification(item("lineup_changed", payload))).toEqual({
      title: "A commissioner changed your lineup",
      body: "Your Divisional lineup in Family League.",
      path: "/leagues/3/teams/12",
    });
  });

  it("words the player alerts and links them to the team or the standings", () => {
    const payload = { seasonId: 9, teamId: 12, round: 1 };
    expect(describeNotification(item("starter_out", payload))).toEqual({
      title: "A starter is hurt",
      body: "Check your Wild Card lineup in Family League.",
      path: "/leagues/3/teams/12",
    });
    expect(describeNotification(item("player_scored", payload)).path).toBe("/leagues/3/teams/12");
    expect(describeNotification(item("round_result", payload))).toEqual({
      title: "Wild Card round results",
      body: "See the standings in Family League.",
      path: "/leagues/3",
    });
    const moved = { seasonId: 9, teamId: 12, round: 2, rank: 1, rankChange: 2 };
    expect(describeNotification(item("round_result", moved))).toMatchObject({
      title: "Divisional round results",
      body: "You're 1st in Family League, up 2 spots.",
    });
    const dropped = { seasonId: 9, teamId: 12, round: 3, rank: 3, rankChange: -1 };
    expect(describeNotification(item("round_result", dropped))).toMatchObject({
      title: "Conference Championship results",
      body: "You're 3rd in Family League, down 1 spot.",
    });
    const final = { seasonId: 9, teamId: 12, round: 4, rank: 12, rankChange: 0 };
    expect(describeNotification(item("round_result", final))).toMatchObject({
      title: "Super Bowl results",
      body: "You finished 12th in Family League.",
    });
    expect(describeNotification(item("team_eliminated", { seasonId: 9, teamId: 12 }))).toEqual({
      title: "Your last player's team lost",
      body: "You're out of players in Family League.",
      path: "/leagues/3",
    });
  });

  it("points the weekly recap notification at the Feed, where the recap is open", () => {
    expect(describeNotification(item("round_recap", { seasonId: 9, round: 1 }))).toEqual({
      title: "The weekly recap is in",
      body: "Check out the Wild Card recap in Family League.",
      path: "/leagues/3/feed",
    });
  });

  it("words a mention and opens the league's feed", () => {
    expect(describeNotification(item("mention", { seasonId: 9, messageId: 41 }))).toEqual({
      title: "You were mentioned",
      body: "Someone tagged you in the Family League chat.",
      path: "/leagues/3/feed",
    });
  });

  it("words an announcement and opens the league home", () => {
    expect(describeNotification(item("announcement", { seasonId: 9 }))).toEqual({
      title: "New announcement",
      body: "Your commissioner posted in Family League.",
      path: "/leagues/3",
    });
  });

  it("still links a kind this build does not know to its league", () => {
    expect(describeNotification(item("player_eliminated"))).toEqual({
      title: "Family League",
      body: "Something new in your league.",
      path: "/leagues/3",
    });
  });

  it("names the player who scored, counting the others and the touchdowns", () => {
    const base = { seasonId: 9, teamId: 12, round: 1, playerId: 5 };
    const scored = (payload: InboxItem["payload"], playerName: string | null) =>
      describeNotification({ ...item("player_scored", payload), playerName });
    expect(scored({ ...base, touchdowns: 1, scorers: 1 }, "Baker Mayfield")).toMatchObject({
      title: "Touchdown!",
      body: "Baker Mayfield scored in Family League.",
    });
    expect(scored({ ...base, touchdowns: 3, scorers: 2 }, "Baker Mayfield")).toMatchObject({
      title: "3 touchdowns!",
      body: "Baker Mayfield and 1 other scored in Family League.",
    });
    expect(scored({ ...base, touchdowns: 3, scorers: 3 }, "Baker Mayfield").body).toBe(
      "Baker Mayfield and 2 others scored in Family League.",
    );
  });

  it("keeps the old wording for a touchdown entry that has no player", () => {
    expect(describeNotification(item("player_scored", { seasonId: 9, teamId: 12 }))).toMatchObject({
      title: "Touchdown!",
      body: "One of your starters scored in Family League.",
    });
  });
});
