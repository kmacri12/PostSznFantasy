export type LeagueRole = "commissioner" | "member";

/** One season of a league as the caller may open it. */
export interface SeasonSummary {
  id: number;
  year: number;
  /** The Super Bowl is final: the season is a read-only archive. */
  finished: boolean;
  /** The league's latest season: its addresses carry no year. */
  current: boolean;
  draftStatus: DraftStatus;
  /** The caller's team that year; null when they had none. */
  myTeamId: number | null;
}

/** One entry of the user's league list: the league and where its latest season stands. */
export interface LeagueByUser {
  id: number;
  name: string;
  avatarUrl?: string | null;
  seasonId: number;
  /** The latest season's year. */
  season: number;
  isCommissioner: boolean;
  userTeamId: number | null;
  /** Events in the league feed this member hasn't seen: drives the nav dot. */
  hasNewActivity: boolean;
  /** Unseen feed events and messages: the number on the Feed tab. */
  newActivityCount: number;
  finished: boolean;
  draftStatus: DraftStatus;
  /** Every season, oldest first. */
  seasons: SeasonSummary[];
}

/** A league the caller left: only the finished seasons they owned a team in. */
export interface PastLeague {
  id: number;
  name: string;
  seasons: SeasonSummary[];
}

export interface MemberSummary {
  userId: number;
  username: string;
  role: LeagueRole;
  avatarUrl?: string | null;
  teamId: number | null;
  teamName: string | null;
  teamAvatarUrl?: string | null;
}

export type DraftStatus =
  | "unscheduled"
  | "scheduled"
  | "lobby"
  | "in_progress"
  | "paused"
  | "completed";

/** A season's home data: teams, draft status and what the caller may do in it. */
export interface SeasonOverview {
  id: number;
  leagueId: number;
  leagueName: string;
  year: number;
  finished: boolean;
  /** The season is open and the caller is an active member. */
  canEdit: boolean;
  /** The season is open and the caller is a commissioner. */
  canCommission: boolean;
  /** The caller left the league and reads this finished season as history. */
  isFormerMember: boolean;
  numberTeams: number;
  openSpots: number;
  myRole: LeagueRole;
  myTeamId: number | null;
  draftStatus: DraftStatus;
  draftStartTime: string | null;
  /** Empty for a former member. */
  members: MemberSummary[];
  teams: TeamBrief[];
}

/** The permanent league: notes, members and its seasons. Not readable by former members. */
export interface Announcement {
  body: string;
  postedAt: string;
  authorName: string | null;
}

export interface LeagueInfo {
  id: number;
  name: string;
  avatarUrl?: string | null;
  notes: string;
  /** Pinned on the league home above everything else; null when there is none. */
  announcement: Announcement | null;
  myRole: LeagueRole;
  currentSeasonId: number;
  /** The latest season is over and no later one exists. */
  canStartSeason: boolean;
  nextYear: number;
  seasons: SeasonSummary[];
  members: MemberSummary[];
}

export interface TeamBrief {
  id: number;
  name: string;
  avatarUrl?: string | null;
  ownerUserId: number | null;
  ownerName: string | null;
}

export interface Invite {
  code: string;
  leagueId: number;
  expiresAt: string | null;
  maxUses: number | null;
  uses: number;
  revoked: boolean;
}

export interface InviteMember {
  displayName: string;
  isCommissioner: boolean;
}

export interface InvitePreview {
  code: string;
  leagueName: string;
  season: number;
  openSpots: number;
  /** No open team: joining is refused until a commissioner raises the team count. */
  full: boolean;
  members: InviteMember[];
  joinable: boolean;
  reason: string | null;
}

export interface JoinResult {
  leagueId: number;
  seasonId: number | null;
  teamId: number | null;
  alreadyMember: boolean;
}

export interface StarterProgress {
  finished: number;
  live: number;
  toPlay: number;
  notPlaying: number;
}

export interface StandingTieReason {
  rule: "round_score" | "super_bowl_winner";
  round: number | null;
  overTeamId: number;
  overTeamName: string;
  aheadValue: number;
  behindValue: number;
  /** The deciding step in words, e.g. "higher Divisional score (20 to 10)". */
  detail: string;
  /** `detail` worded for the team ranked above. */
  message: string;
}

export interface StandingsRow {
  teamId: number;
  /** Null before the draft, when the rows are the team slots. */
  rank: number | null;
  teamName: string;
  teamAvatarUrl?: string | null;
  teamPicture?: TeamPicture | null;
  /** Null for an open slot. */
  owner: string | null;
  isCommissioner: boolean;
  playersLeft: number;
  wildCard: number;
  divisional: number;
  confChamp: number;
  superBowl: number;
  total: number;
  /** Set when this team is ordered above the next one by the tiebreaker chain. */
  tieReason: StandingTieReason | null;
  progress: StarterProgress;
  /** Every rostered player by status; null before the draft or without players. */
  rosterStatus?: RosterStatusCounts | null;
  /** Places moved up (negative: down) in the latest finished round from Divisional on; null when not shown. */
  rankChange?: number | null;
}

/** A team's whole roster by status in the latest round that has kicked off. */
export interface RosterStatusCounts {
  advanced: number;
  live: number;
  toPlay: number;
  eliminated: number;
}

export interface Standings {
  /** `pre_draft`: no standings yet, rows are the season's team slots (points and ranks unset). */
  phase: "pre_draft" | "live";
  /** The round the live counts describe (1-4). */
  round: number;
  /** The next round while its lineup is open and the recap still shows (Tuesday midnight Eastern until Wednesday midnight). */
  lineupNudgeRound?: number | null;
  gamesInProgress: number;
  /** Games of that round that are over. */
  gamesFinal: number;
  /** Games of that round that have not started. */
  gamesToPlay: number;
  /** Players left summed over the whole league. */
  playersLeft: number;
  teams: StandingsRow[];
}

export interface TeamSummary {
  id: number;
  name: string;
  ownerId: number | null;
  ownerName: string | null;
  picksMade: number;
}

export interface NextGame {
  opponentAbv: string | null;
  gameTimeEpoch: string | null;
  status: string | null;
}

export interface RosterPlayer {
  id: number;
  name: string;
  position: string;
  teamAbv?: string | null;
  isActive: boolean;
  /** Out, Doubtful, Questionable or Injured Reserve; null when healthy or unreported. */
  injuryStatus?: string | null;
  nextGame: NextGame | null;
  /** Team QB / team K: his slot scores every QB (K) on his NFL team. */
  scoresWholeTeam?: boolean;
}

export type PlayerRoundStatus = "alive" | "eliminated" | "bye";
export type GameState = "scheduled" | "live" | "final";

export interface LineupPlayer extends RosterPlayer {
  status: PlayerRoundStatus;
  /** Scheduled kickoff of their game that round (ISO), which is when they lock. */
  kickoff: string | null;
  locked: boolean;
  /** Their game that round; null on a bye or before it is scheduled. */
  gameState: GameState | null;
  /** The live game's clock as the upstream reports it; may be empty between plays. */
  gameClock: string | null;
  /** The other team in that round's game, and whether he is at home; null without a game. */
  opponentAbv: string | null;
  isHome: boolean | null;
  /** That game's score for his team and the opponent; null before there is one. */
  teamScore: number | null;
  opponentScore: number | null;
  /** Counted points in that round (league scoring, round multiplier); null before any stats. */
  points: number | null;
  /** The round's stats on one line, "14/21, 168 yds, 2 TD, 0 INT"; null before any stats. */
  statLine: string | null;
  /** For an eliminated player, the round his team lost in. */
  eliminatedRound: number | null;
  scoreChange: ScoreChange | null;
  /** What made up the points, one line per scoring stat, before the round multiplier. */
  pointsBreakdown: PointsBreakdownLine[];
}

export interface PointsBreakdownLine {
  label: string;
  points: number;
}

/** The latest stat correction to a player's score in a round. */
export interface ScoreChange {
  previousPoints: number;
  newPoints: number;
  changedAt: string;
}

/** What a commissioner did to a slot; an override is permanent, the asterisk is not. */
export interface SlotMark {
  kind: "override" | "commissioner_set";
  actorName: string | null;
  at: string;
}

export interface LineupSlot {
  index: number;
  slot: string;
  player: LineupPlayer | null;
  mark: SlotMark | null;
}

export interface RoundLineup {
  round: number;
  slots: LineupSlot[];
  unassigned: LineupPlayer[];
  eliminated: LineupPlayer[];
  emptyStarterSlots: number;
  /** The round's points multiplier: each player's points are their breakdown times it. */
  multiplier: number;
  firstKickoff: string | null;
}

/** A team without an uploaded picture: indices into `components/common/generatedPicture.tsx`. */
export interface TeamPicture {
  color: number;
  icon: number;
}

export interface TeamDetails {
  id: number;
  name: string;
  avatarUrl?: string | null;
  picture?: TeamPicture | null;
  seasonId: number;
  ownerName: string | null;
  canEdit: boolean;
  canSetLineup: boolean;
  /** A commissioner may also move locked players, after confirming. */
  canOverride: boolean;
  roster: RosterPlayer[];
  lineups: RoundLineup[];
}

export interface DraftPick {
  id: number;
  draftId: number;
  teamId: number;
  playerId: number;
  playerName: string | null;
  position: string | null;
  teamAbv?: string | null;
  scoresWholeTeam?: boolean;
  numberRound: number;
  numberPickOverall: number;
  numberPickInRound: number;
  autopick: boolean;
  source: PickSource;
}

/** How a pick was made: by its manager, by auto-pick (and why) or by the commissioner. */
export type PickSource =
  | "manager"
  | "timer"
  | "autopilot"
  | "no_owner"
  | "commissioner_auto"
  | "commissioner_assigned";

export interface DraftSlot {
  slot: number;
  teamId: number;
  teamName: string;
  teamAvatarUrl?: string | null;
  teamPicture?: TeamPicture | null;
  ownerName: string | null;
  ownerUserId: number | null;
}

export interface ReservedPick {
  pickNumber: number;
  teamId: number;
  playerId: number;
  playerName: string | null;
  position: string | null;
  teamAbv: string | null;
}

export type DraftType = "snake" | "linear" | "third_round_reversal";
export type PickTimeoutAction = "queue_then_best_available" | "best_available";

export interface DraftState {
  draftId: number;
  seasonId: number;
  status: DraftStatus;
  startTime: string | null;
  draftType: DraftType;
  rounds: number;
  timePerPickSeconds: number;
  pickTimeoutAction: PickTimeoutAction;
  pickStartedAt: string | null;
  currentPickDeadline: string | null;
  pausedRemainingSeconds: number | null;
  serverTime: string;
  orderLocked: boolean;
  order: DraftSlot[];
  unassignedTeamIds: number[];
  picks: DraftPick[];
  /** Players a commissioner assigned to slots that have not come up yet. */
  reservedPicks: ReservedPick[];
  totalPicks: number;
  currentPickOverall: number | null;
  onTheClockTeamId: number | null;
  onDeckTeamId: number | null;
  /** Only positions with a real cap; a team at its cap can't draft more of them. */
  positionCaps: Record<string, number>;
  /** First Wild Card kickoff: no draft can be scheduled or started after it. */
  draftCutoff: string | null;
  /** Teams the clock picks for about 10 seconds into their turn. */
  autopilotTeamIds: number[];
  playoffFieldSet: boolean;
}

export interface DraftSnapshot extends DraftState {
  queue: number[];
  presence: number[];
  myTeamId: number | null;
}

/** Settings arrive flat in camelCase: numbers, booleans and enum strings. */
export type LeagueSettings = Record<string, number | string | boolean> & {
  id: number;
  seasonId: number;
};

export interface PlayerSummary {
  id: number;
  name: string;
  position: string;
  teamAbv?: string;
  team?: { teamAbv?: string };
  /** Not served yet; the card lists hide these players once the API sets it. */
  eliminated?: boolean;
  injuryStatus?: string | null;
  scoresWholeTeam?: boolean;
}

export interface SyncResult {
  status: string;
  durationMs: number;
  synced: { teams: number; players: number; stats: number; games: number };
}

export interface SyncStatus {
  kind: string;
  lastSyncedAt: string;
  /** The daily API cap stopped live polling, so the data is going stale. */
  budgetExhausted: boolean;
}

export type ActivityKind =
  | "lineup_move"
  | "commissioner_override"
  | "stat_correction"
  | "settings_change"
  | "league_created"
  | "membership_joined"
  | "membership_left"
  | "role_changed"
  | "draft_order_randomized"
  | "draft_order_changed"
  | "draft_started"
  | "draft_completed"
  | "draft_pick_assigned"
  | "draft_time_set"
  | "announcement"
  | "round_recap";

interface ActivityBase {
  id: number;
  createdAt: string;
  teamId: number | null;
  teamName: string | null;
  actorUserId: number | null;
  actorName: string | null;
  /** Newer than the viewer last looked, and not their own doing. */
  isNew: boolean;
}

export interface LineupMovePayload {
  round: number;
  playerId: number;
  playerName: string;
  fromSlot: string | null;
  toSlot: string | null;
  displaced: { playerId: number; playerName: string; toSlot: string | null } | null;
  changedSlots: number[];
  byCommissioner: boolean;
  /** On a `commissioner_override`: after kickoff (a locked player or past round), flagged red. */
  locked?: boolean;
}

export type ActivityEvent = ActivityBase &
  (
    | { kind: "lineup_move" | "commissioner_override"; payload: LineupMovePayload }
    | {
        kind: "stat_correction";
        payload: {
          round: number;
          gameId: string;
          playerId: number;
          playerName: string;
          previousPoints: number;
          newPoints: number;
        };
      }
    | {
        kind: "settings_change";
        payload: { changes: { field: string; before: unknown; after: unknown }[] };
      }
    | { kind: "league_created"; payload: { leagueName: string } }
    | {
        kind: "membership_joined";
        payload: { role: "commissioner" | "member"; teamName: string | null };
      }
    | { kind: "membership_left"; payload: { userId: number; userName: string } }
    | {
        kind: "role_changed";
        payload: { userId: number; userName: string; role: "commissioner" | "member" };
      }
    | {
        kind: "draft_order_randomized";
        payload: { order: { position: number; teamId: number; teamName: string }[] };
      }
    | {
        kind: "draft_order_changed";
        payload: {
          moves: {
            teamId: number;
            teamName: string;
            fromPosition: number | null;
            toPosition: number | null;
          }[];
        };
      }
    | { kind: "draft_started"; payload: { teamCount: number; rounds: number } }
    | { kind: "draft_completed"; payload: { picks: number } }
    | { kind: "announcement"; payload: { body: string } }
    | {
        kind: "round_recap";
        payload: { round: number; highlights: RoundHighlight[]; teamScores?: TeamScore[] };
      }
    | {
        kind: "draft_time_set";
        payload: { startTime: string | null; previousStartTime: string | null };
      }
    | {
        kind: "draft_pick_assigned";
        payload: {
          pickNumber: number;
          teamName: string;
          playerId: number;
          playerName: string;
          scheduled: boolean;
          replacedPlayerName: string | null;
          /** The commissioner's "Auto-pick now"; missing on older events. */
          autoPick?: boolean;
        };
      }
  );

export interface ActivityFeed {
  events: ActivityEvent[];
  /** Pass as `before` for the next older page; null on the last page. */
  nextBefore: number | null;
  hasNew: boolean;
}

export type FeedEventItem = ActivityEvent & { type: "event" };

export interface ReplyQuote {
  id: number;
  authorName: string | null;
  /** The start of the quoted text, or "GIF"; empty once the original was deleted. */
  snippet: string;
  deleted: boolean;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  mine: boolean;
  /** Display names, oldest reaction first. */
  names: string[];
}

export interface MessageMention {
  userId: number;
  name: string;
}

export interface FeedMessageItem {
  type: "message";
  id: number;
  createdAt: string;
  authorUserId: number | null;
  authorName: string | null;
  body: string;
  gifUrl: string | null;
  /** The author, or a commissioner. */
  canDelete: boolean;
  /** The author, within five minutes of sending. */
  canEdit: boolean;
  editedAt: string | null;
  isNew: boolean;
  replyTo: ReplyQuote | null;
  mentions: MessageMention[];
  reactions: MessageReaction[];
}

export type FeedItem = FeedEventItem | FeedMessageItem;

/** Events and chat merged, newest first; `nextBefore` is an opaque cursor. */
export interface Feed {
  items: FeedItem[];
  nextBefore: string | null;
  hasNew: boolean;
  /** False in an archived season and for a former member. */
  canPost: boolean;
}

export interface RecapTeam {
  teamId: number;
  teamName: string;
  owner: string;
  total: number;
}

export interface AwardWinner {
  key: string;
  title: string;
  teamId: number;
  teamName: string;
  owner: string;
  playerId: number | null;
  playerName: string | null;
  position: string | null;
  round: number | null;
  /** Counted points; for the draft awards places gained or lost, for the bench award bench points. */
  value: number;
  /** Per-position draft awards only: order drafted and finish by counted points within the position. */
  draftedAs: number | null;
  finishedAs: number | null;
  /** Overall pick number the player was taken at; draft awards only. */
  pickNumber: number | null;
  points: number | null;
}

export interface SeasonRecap {
  seasonId: number;
  leagueId: number;
  year: number;
  finished: boolean;
  /** More than one when the title is tied all the way down the tiebreaker chain. */
  champions: RecapTeam[];
  standings: Standings;
  nextSeasonId: number | null;
  awards: AwardWinner[];
}

/** One player's regular season totals, by camelCase stat name (`passingYards`, ...). */
export interface PlayerSeasonLine {
  season: string;
  playerId: number;
  [stat: string]: unknown;
}

/** One inbox entry; the inbox words and links each kind (inboxView.ts). */
export interface InboxItem {
  id: number;
  kind: string;
  leagueId: number;
  leagueName: string;
  /** Whole numbers only: seasonId, and teamId and round where the kind has them. */
  payload: {
    seasonId?: number;
    teamId?: number;
    round?: number;
    messageId?: number;
    /** Touchdown alerts: who scored most, how many touchdowns, and how many players scored. */
    playerId?: number;
    touchdowns?: number;
    scorers?: number;
    /** Round results: the team's rank after the round and places moved (up is positive). */
    rank?: number;
    rankChange?: number;
  };
  /** The name behind `payload.playerId`, when the entry has one. */
  playerName?: string | null;
  createdAt: string;
  read: boolean;
}

export interface Inbox {
  items: InboxItem[];
  unreadCount: number;
}

export interface BracketPlayer {
  id: number;
  name: string;
  position: string;
  /** Regular-season fantasy points under the league's scoring. */
  points: number;
}

export interface BracketTeam {
  id: number;
  abbreviation: string;
  city: string;
  name: string;
  logoUrl: string | null;
  topPlayers: BracketPlayer[];
}

export interface BracketMyPlayer {
  id: number;
  name: string;
  position: string;
  teamId: number;
  role: "starter" | "bench";
}

export interface BracketGame {
  id: string | null;
  kickoff: string | null;
  state: GameState;
  clock: string | null;
  home: BracketTeam | null;
  away: BracketTeam | null;
  homePoints: number | null;
  awayPoints: number | null;
  winnerTeamId: number | null;
  myPlayers: BracketMyPlayer[];
}

export interface BracketRound {
  round: number;
  games: BracketGame[];
}

export interface GamePlayer {
  id: number;
  name: string;
  position: string;
  /** This game's fantasy points with the round multiplier; null before he has a line. */
  points: number | null;
  /** The fantasy team his points count for; null when nobody in the league drafted him. */
  fantasyTeam: string | null;
  mine: boolean;
}

export interface GameSide {
  team: BracketTeam;
  points: number | null;
  players: GamePlayer[];
}

export interface PlayerRoundLine {
  round: number;
  state: GameState;
  clock: string | null;
  statLine: string | null;
  /** This game's fantasy points with the round multiplier. */
  points: number;
  pointsBreakdown: PointsBreakdownLine[];
  multiplier: number;
}

/** One player's playoff fantasy points so far, his own games with the round multipliers. */
export interface PlayerPlayoffPoints {
  playerId: number;
  points: number;
  /** His postseason stats added up, null without any. */
  statLine: string | null;
  games: number;
}

/** `GET /api/seasons/{id}/postseason-points`: `started` once the first Wild Card game kicked off. */
export interface PostseasonPoints {
  started: boolean;
  players: PlayerPlayoffPoints[];
}

/** One player's postseason games under a season's scoring: the sheet opened from the schedule. */
export interface PlayerPostseason {
  id: number;
  name: string;
  position: string;
  teamAbv: string | null;
  injuryStatus: string | null;
  fantasyTeam: string | null;
  mine: boolean;
  rounds: PlayerRoundLine[];
}

/** One schedule game as a stat page: each side's players, best first. */
export interface GamePlayers {
  id: string;
  round: number;
  state: GameState;
  clock: string | null;
  away: GameSide;
  home: GameSide;
}

export interface Bracket {
  year: number;
  currentRound: number;
  /** The next round while the finished round's recap shows and its games are scheduled. */
  upcomingRound?: number | null;
  rounds: BracketRound[];
  /** Top seeds sitting out the Wild Card round. */
  byes: BracketTeam[];
}

export interface TeamScore {
  teamId: number;
  teamName: string;
  points: number;
}

export interface RoundHighlight {
  kind: string;
  text: string;
  teamId: number | null;
  /** The number to set big beside the line ("112.3", "+3", "-2"); null when there is none. */
  stat?: string | null;
}

/** The notable things of the finished round on display (null from the API otherwise). */
export interface RoundRecap {
  round: number;
  highlights: RoundHighlight[];
  /** Every owned team's points in the round, best first. */
  teamScores?: TeamScore[];
}

export interface Features {
  bracket: boolean;
}
