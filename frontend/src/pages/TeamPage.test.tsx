import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TeamDetails } from "../api/types";
import { SeasonContext } from "../contexts/SeasonContext";
import { lineupPlayer, roundLineup, slot } from "../test/lineup";
import { testSeason } from "../test/season";
import TeamPage from "./TeamPage";

const mocks = vi.hoisted(() => ({
  archived: false,
  team: null as unknown,
  settings: undefined as unknown,
  nudgeRound: null as number | null,
}));

const allen = lineupPlayer({
  id: 1,
  name: "Josh Allen",
  position: "QB",
  gameState: "live",
  gameClock: "Q3 8:42",
  statLine: "14/21, 168 yds, 2 TD, 0 INT",
  points: 17.4,
});
const nacua = lineupPlayer({ id: 2, name: "Puka Nacua", position: "WR", points: 13.4 });
const flowers = lineupPlayer({
  id: 3,
  name: "Zay Flowers",
  position: "WR",
  status: "eliminated",
  eliminatedRound: 2,
});

const team = {
  id: 7,
  name: "Gridiron",
  seasonId: 3,
  ownerName: "kyle",
  canEdit: true,
  canSetLineup: true,
  canOverride: true,
  roster: [allen, nacua, flowers],
  lineups: [
    roundLineup(1),
    roundLineup(2),
    roundLineup(3, {
      slots: [slot(0, "QB", allen), slot(1, "BENCH", nacua)],
      eliminated: [flowers],
      firstKickoff: "2020-01-01T00:00:00Z",
    }),
    roundLineup(4),
  ],
} as unknown as TeamDetails;

vi.mock("../api/queries", () => ({
  needsOverrideConfirmation: () => false,
  useTeam: () => ({ isLoading: false, isError: false, data: mocks.team ?? team }),
  useLeagueSettings: () => ({ data: mocks.settings }),
  useStandings: () => ({
    data: {
      ...(mocks.nudgeRound ? { round: 1, lineupNudgeRound: mocks.nudgeRound } : {}),
      teams: [{ teamId: 7, rank: 2, total: 71.6 }],
    },
  }),
  usePlayerSeasonLine: () => ({ isPending: false, data: null }),
  useMoveInLineup: () => ({ mutate: vi.fn(), reset: vi.fn(), error: null, isPending: false }),
  useLeagueInfo: () => ({ data: undefined }),
  useRenameTeam: () => ({ mutateAsync: vi.fn(), error: null, isPending: false }),
  useSetAvatar: () => ({ mutateAsync: vi.fn(), reset: vi.fn(), error: null }),
}));
vi.mock("../components/common/LiveStatsNotice", () => ({ default: () => null }));

const undrafted = {
  ...team,
  roster: [],
  lineups: [1, 2, 3, 4].map((round) =>
    roundLineup(round, {
      slots: [slot(0, "QB"), slot(1, "RB"), slot(2, "K"), slot(3, "BENCH"), slot(4, "BENCH")],
      emptyStarterSlots: 3,
    }),
  ),
} as unknown as TeamDetails;

const renderTeam = (myTeamId: number | null = 7) =>
  render(
    <MemoryRouter initialEntries={["/leagues/3/seasons/2025/teams/7"]}>
      <SeasonContext.Provider
        value={testSeason({
          myTeamId,
          ...(mocks.archived ? { finished: true, canEdit: false } : {}),
        })}
      >
        <Routes>
          <Route path="/leagues/:leagueId/seasons/:year/teams/:teamId" element={<TeamPage />} />
        </Routes>
      </SeasonContext.Provider>
    </MemoryRouter>,
  );

beforeEach(() => {
  mocks.archived = false;
  mocks.team = null;
  mocks.settings = undefined;
});

describe("TeamPage", () => {
  it("heads the page with the team, who owns it, the rank and the total", () => {
    renderTeam();
    expect(screen.getByRole("heading", { name: "Gridiron" })).toBeInTheDocument();
    expect(screen.getByText("You · rank 2")).toBeInTheDocument();
    expect(screen.getByText("71.6")).toBeInTheDocument();
    renderTeam(null);
    expect(screen.getByText("kyle · rank 2")).toBeInTheDocument();
  });

  it("opens on the current round with Starters, Bench and Eliminated groups", () => {
    renderTeam();
    expect(
      screen.getByRole("tab", { name: /Conference Championship/, selected: true }),
    ).toBeInTheDocument();
    const starters = screen.getByRole("region", { name: "Starters" });
    expect(within(starters).getByText("Josh Allen · KC")).toBeInTheDocument();
    expect(within(starters).getByText("Q3 8:42 · 14/21, 168 yds, 2 TD, 0 INT")).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Bench" })).getByText("Puka Nacua · KC"),
    ).toBeInTheDocument();
    const eliminated = screen.getByRole("region", { name: "Eliminated" });
    expect(within(eliminated).getByText("Eliminated in Divisional")).toBeInTheDocument();
  });

  it("keeps every earlier round's losers in Eliminated, latest round first", () => {
    const wildCardLoser = lineupPlayer({
      id: 4,
      name: "Dak Prescott",
      position: "QB",
      status: "eliminated",
      eliminatedRound: 1,
    });
    mocks.team = {
      ...team,
      lineups: [
        roundLineup(1),
        roundLineup(2),
        roundLineup(3, {
          eliminated: [flowers, wildCardLoser],
          firstKickoff: "2020-01-01T00:00:00Z",
        }),
        roundLineup(4),
      ],
    } as unknown as TeamDetails;
    renderTeam();
    const eliminated = screen.getByRole("region", { name: "Eliminated" });
    expect(
      within(eliminated)
        .getAllByText(/^Eliminated in /)
        .map((row) => row.textContent),
    ).toEqual(["Eliminated in Divisional", "Eliminated in Wild Card"]);
  });

  it("shows the same lineup, empty, before the draft, with team QB help", () => {
    mocks.team = undrafted;
    mocks.settings = { teamQb: true, teamK: false };
    renderTeam();
    expect(screen.getByRole("tab", { name: /Wild Card/, selected: true })).toBeInTheDocument();
    const starters = screen.getByRole("region", { name: "Starters" });
    expect(within(starters).getAllByText("Empty")).toHaveLength(3);
    expect(within(starters).getByRole("button", { name: "About team QB" })).toBeInTheDocument();
    expect(within(starters).queryByRole("button", { name: "About team K" })).toBeNull();
    expect(screen.getByRole("region", { name: "Bench" })).toHaveTextContent("No players yet");
    expect(screen.getByRole("region", { name: "Eliminated" })).toHaveTextContent("No one yet");
    expect(screen.queryByText("Plan your draft")).toBeNull();
  });

  it("warns about a hurt starter who can still be swapped and jumps to the bench", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const original = team.lineups[2];
    team.lineups[2] = roundLineup(3, {
      slots: [
        slot(0, "QB", { ...allen, gameState: null, injuryStatus: "Out" }),
        slot(1, "BENCH", nacua),
      ],
      firstKickoff: "2099-01-01T00:00:00Z",
    });
    try {
      renderTeam();
      expect(
        screen.getByText("Josh Allen is Out. Swap him out before his game starts."),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Go to bench" }));
      expect(scrollIntoView).toHaveBeenCalled();
      expect(screen.getByRole("region", { name: "Bench" })).toHaveAttribute("id", "lineup-bench");
    } finally {
      team.lineups[2] = original as (typeof team.lineups)[number];
    }
  });

  it("shows no hurt-starter banner when nobody is hurt", () => {
    renderTeam();
    expect(screen.queryByRole("button", { name: "Go to bench" })).toBeNull();
  });

  it("switches round from the strip", () => {
    renderTeam();
    fireEvent.click(screen.getByRole("tab", { name: /Super Bowl/ }));
    expect(screen.getByRole("tab", { name: /Super Bowl/, selected: true })).toBeInTheDocument();
    expect(screen.queryByText("Josh Allen")).toBeNull();
  });

  it("opens the player sheet from a name", () => {
    renderTeam();
    fireEvent.click(screen.getByRole("button", { name: "WR Puka Nacua" }));
    expect(screen.getByRole("heading", { name: "Puka Nacua" })).toBeInTheDocument();
  });

  it("opens team settings from the cog, where the owner can rename the team", () => {
    renderTeam();
    expect(screen.queryByRole("button", { name: "Rename team" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Team settings" }));
    const sheet = screen.getByRole("dialog", { name: "Team settings" });
    expect(within(sheet).getByRole("button", { name: /Team name/ })).toBeInTheDocument();
    expect(within(sheet).getByRole("button", { name: /Team picture/ })).toBeInTheDocument();
    expect(sheet).toHaveTextContent("Owner");
    expect(screen.queryByText(/archived/i)).toBeNull();
  });

  it("shows the same team settings read-only, and explains why, once the season is over", () => {
    mocks.archived = true;
    renderTeam();
    fireEvent.click(screen.getByRole("button", { name: "Team settings" }));
    const sheet = screen.getByRole("dialog", { name: "Team settings" });
    expect(sheet).toHaveTextContent("Gridiron");
    expect(within(sheet).queryByRole("button", { name: /Team name/ })).toBeNull();
    expect(within(sheet).queryByRole("button", { name: /Team picture/ })).toBeNull();
    expect(screen.getByText(/archived/i)).toBeInTheDocument();
  });

  it("keeps the set-your-lineup bubble until the next round's tab is tapped", () => {
    localStorage.clear();
    mocks.nudgeRound = 2;
    renderTeam();
    expect(screen.getByRole("note")).toHaveTextContent("Don't forget to set your lineup!");
    // Tapping anywhere else leaves it up.
    fireEvent.click(document.body);
    expect(screen.getByRole("note")).toBeInTheDocument();
    // So does coming back: it is only the tab that clears it.
    cleanup();
    renderTeam();
    expect(screen.getByRole("note")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Divisional/ }));
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    cleanup();
    renderTeam();
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    mocks.nudgeRound = null;
  });
});
