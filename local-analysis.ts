export type GameInput = {
  opponent: string;
  playedAt: string;
  ourScore: number;
  opponentScore: number;
  gameLog: string;
  memo?: string;
};

export type Candidate = {
  name: string;
  score: number;
  reason: string;
};

export type AnalysisResult = {
  mvp: { name: string; reason: string };
  mvpCandidates: Candidate[];
  stats: {
    hits: number;
    extraBaseHits: number;
    walks: number;
    strikeouts: number;
    errors: number;
    steals: number;
    bunts: number;
    wildPitches: number;
  };
  outcomeLabel: string;
  factors: { type: "good" | "bad"; text: string }[];
  opponentAnalysis: string[];
  nextActions: string[];
};

export type SavedGame = {
  id: string;
  createdAt: string;
  input: GameInput;
  result: AnalysisResult;
};
