import type { InboxItem } from "../../api/types";
import { leaguePath, seasonPaths } from "../../routes";
import { ROUND_LABELS } from "../team/lineup";

export interface InboxLine {
  title: string;
  body: string;
  /** Where tapping the entry goes: the same page its push opens. */
  path: string;
}

const scoredTitle = (touchdowns: number | undefined): string =>
  touchdowns && touchdowns > 1 ? `${touchdowns} touchdowns!` : "Touchdown!";

/** Names who scored; entries from before the name was kept say "one of your starters". */
const scoredBody = (item: InboxItem, league: string): string => {
  const name = item.playerName;
  if (!name) return `One of your starters scored in ${league}.`;
  const others = (item.payload.scorers ?? 1) - 1;
  const who = others > 0 ? `${name} and ${others} other${others === 1 ? "" : "s"}` : name;
  return `${who} scored in ${league}.`;
};

/** "Divisional round results" but "Super Bowl results", as the push titles them. */
const roundResultsTitle = (roundNumber: number | undefined): string => {
  const name = roundNumber ? ROUND_LABELS[roundNumber] : undefined;
  if (!name || !roundNumber) return "Round results";
  return roundNumber <= 2 ? `${name} round results` : `${name} results`;
};

const ordinal = (n: number): string => {
  const teen = n % 100 >= 10 && n % 100 <= 20;
  const suffix = teen ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10];
  return `${n}${suffix ?? "th"}`;
};

/** "You're 1st in Family League, up 2 spots."; entries from before the rank was kept point at the standings. */
const roundResultsBody = (item: InboxItem, league: string): string => {
  const { rank, rankChange = 0, round: roundNumber } = item.payload;
  if (!rank) return `See the standings in ${league}.`;
  const standing = roundNumber === 4 ? "You finished" : "You're";
  const spots = Math.abs(rankChange) === 1 ? "spot" : "spots";
  const move =
    rankChange === 0 ? "" : `, ${rankChange > 0 ? "up" : "down"} ${Math.abs(rankChange)} ${spots}`;
  return `${standing} ${ordinal(rank)} in ${league}${move}.`;
};

/** Wording and link for one inbox entry; an unknown kind (a newer API) still links to its league. */
export const describeNotification = (item: InboxItem): InboxLine => {
  // Entries are at most 30 days old, so they belong to the league's current season, the one
  // whose addresses carry no year (the year argument is unused for it).
  const paths = seasonPaths(item.leagueId, "", true);
  const league = item.leagueName;
  const team = item.payload.teamId;
  const round = item.payload.round ? (ROUND_LABELS[item.payload.round] ?? "") : "";
  switch (item.kind) {
    case "draft_turn":
      return {
        title: "You're on the clock",
        body: "It's your turn to pick!",
        path: paths.draft,
      };
    case "draft_lobby":
      return { title: "The draft lobby is open", body: league, path: paths.draft };
    case "draft_started":
      return { title: "The draft has started", body: league, path: paths.draft };
    case "draft_scheduled":
      return {
        title: "The draft time is set",
        body: `${league}. Open the draft page to see it in your time zone.`,
        path: paths.draft,
      };
    case "draft_soon":
      return {
        title: "Your draft is scheduled soon",
        body: `${league}. Your commissioner starts it.`,
        path: paths.draft,
      };
    case "lineup_lock":
      return {
        title: "Lineup locks in about an hour",
        body: `You have an empty ${round ? `${round} ` : ""}starter slot in ${league}.`,
        path: team ? paths.team(team) : paths.home,
      };
    case "lineup_tomorrow":
      return {
        title: "Your lineup isn't set",
        body: `You have an empty ${round ? `${round} ` : ""}starter slot in ${league}.`,
        path: team ? paths.team(team) : paths.home,
      };
    case "lineup_changed":
      return {
        title: "A commissioner changed your lineup",
        body: `Your ${round ? `${round} ` : ""}lineup in ${league}.`,
        path: team ? paths.team(team) : paths.home,
      };
    case "starter_out":
      return {
        title: "A starter is hurt",
        body: `Check your ${round ? `${round} ` : ""}lineup in ${league}.`,
        path: team ? paths.team(team) : paths.home,
      };
    case "player_scored":
      return {
        title: scoredTitle(item.payload.touchdowns),
        body: scoredBody(item, league),
        path: team ? paths.team(team) : paths.home,
      };
    case "round_result":
      return {
        title: roundResultsTitle(item.payload.round),
        body: roundResultsBody(item, league),
        path: paths.home,
      };
    case "team_eliminated":
      return {
        title: "Your last player's team lost",
        body: `You're out of players in ${league}.`,
        path: paths.home,
      };
    case "round_recap":
      return {
        title: "The weekly recap is in",
        body: `Check out the ${round ? `${round} ` : ""}recap in ${league}.`,
        path: paths.feed,
      };
    case "mention":
      return {
        title: "You were mentioned",
        body: `Someone tagged you in the ${league} chat.`,
        path: paths.feed,
      };
    case "announcement":
      return {
        title: "New announcement",
        body: `Your commissioner posted in ${league}.`,
        path: leaguePath(item.leagueId),
      };
    default:
      return {
        title: league,
        body: "Something new in your league.",
        path: leaguePath(item.leagueId),
      };
  }
};
