import { GameState } from "../types/game";
import { calculateNetWorth } from "../utils/gameLogic";
import { saveBestScore, getBestScore, getStats } from "../utils/storage";
import {
  getProfile,
  generateRunTitle,
  classifyPlaystyle,
  calculateScore,
  calculatePrestigeLevel,
} from "../utils/profileHelpers";
import { getPerkById } from "../data/perks";

interface EndScreenProps {
  state: GameState;
  onPlayAgain: () => void;
  onReplaySeed?: () => void;
}

export function EndScreen({
  state,
  onPlayAgain,
  onReplaySeed,
}: EndScreenProps) {
  const finalNetWorth = calculateNetWorth(state);
  const isNewBest = saveBestScore(finalNetWorth, state.run.seed);
  const bestScore = getBestScore(); // Get updated best score after saving
  const stats = getStats();
  const profile = getProfile();
  const playstyle = classifyPlaystyle(state, state.run.day);
  const runTitle = generateRunTitle(state, playstyle, finalNetWorth, profile);
  const prestigeLevel = calculatePrestigeLevel(finalNetWorth);
  const leaderboardScore = calculateScore(finalNetWorth, prestigeLevel);

  // Calculate "almost" feedback
  const differenceFromBest = profile.bestNetWorth - finalNetWorth;
  const showAlmost = differenceFromBest > 0 && differenceFromBest < 1000;

  // Get perk names for display
  const equippedPerkNames = state.run.equippedPerks
    .map((id) => getPerkById(id))
    .filter((p) => p !== undefined)
    .map((p) => p!.name);

  // Find most profitable asset
  const assets = [
    {
      name: "Index",
      value: state.portfolio.indexValue,
      return: state.run.history.totalIndexReturnPct,
    },
    {
      name: "Spec",
      value: state.portfolio.specValue,
      return: state.run.history.totalSpecReturnPct,
    },
    {
      name: "Bond",
      value: state.portfolio.bondValue,
      return: state.run.history.totalBondReturnPct,
    },
  ];
  const mostProfitable = assets.reduce(
    (max, asset) => (asset.return > max.return ? asset : max),
    assets[0]
  );

  const bestForConstraint =
    state.run.constraint && stats
      ? stats.bestByConstraint[state.run.constraint.id]
      : null;

  return (
    <div className="end-screen">
      <div className="end-content">
        <h1 className="title">Run Complete!</h1>
        <h2 className="run-title">"{runTitle}"</h2>

        {isNewBest && (
          <div className="new-best-banner">🎉 NEW BEST SCORE! 🎉</div>
        )}

        {showAlmost && !isNewBest && (
          <div className="almost-banner">
            You were only ${differenceFromBest.toFixed(0)} away from beating
            your best!
          </div>
        )}

        {prestigeLevel > 0 && (
          <div className="prestige-badge">Prestige Level {prestigeLevel}</div>
        )}

        <div className="results">
          <div className="result-card primary">
            <h2>Final Net Worth</h2>
            <p className="big-number">${finalNetWorth.toFixed(2)}</p>
            {prestigeLevel > 0 && (
              <p className="leaderboard-score">
                Leaderboard Score: ${leaderboardScore.toFixed(2)}
              </p>
            )}
          </div>

          <div className="playstyle-badge">
            <strong>Playstyle:</strong>{" "}
            {playstyle.charAt(0).toUpperCase() + playstyle.slice(1)}
          </div>

          <div className="result-breakdown">
            <h3>Breakdown</h3>
            <div className="breakdown-item">
              <span>Cash:</span>
              <span>${state.player.cash.toFixed(2)}</span>
            </div>
            <div className="breakdown-item">
              <span>Index:</span>
              <span>${state.portfolio.indexValue.toFixed(2)}</span>
            </div>
            <div className="breakdown-item">
              <span>Spec:</span>
              <span>${state.portfolio.specValue.toFixed(2)}</span>
            </div>
            <div className="breakdown-item">
              <span>Bond:</span>
              <span>${state.portfolio.bondValue.toFixed(2)}</span>
            </div>
          </div>

          {state.run.constraint && (
            <div className="constraint-info">
              <h3>Constraint</h3>
              <p>
                <strong>{state.run.constraint.name}</strong>
              </p>
              <p className="small-text">{state.run.constraint.description}</p>
              {bestForConstraint !== null &&
                bestForConstraint !== undefined && (
                  <p className="constraint-best">
                    Best for this constraint: ${bestForConstraint.toFixed(2)}
                    {finalNetWorth >= bestForConstraint && (
                      <span className="new-best-small"> (NEW BEST!)</span>
                    )}
                  </p>
                )}
            </div>
          )}

          {state.run.runModifier && (
            <div className="modifier-info">
              <h3>Run Modifier</h3>
              <p>
                <strong>{state.run.runModifier.name}</strong>
              </p>
              <p className="small-text">{state.run.runModifier.description}</p>
            </div>
          )}

          {equippedPerkNames.length > 0 && (
            <div className="perks-info">
              <h3>Equipped Perks</h3>
              <div className="perks-list">
                {equippedPerkNames.map((name, idx) => (
                  <div key={idx} className="perk-badge-small">
                    {name}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="result-stats">
            <h3>Final Stats</h3>
            <div className="stats-grid">
              <div className="stat-item">
                <span>Finance:</span>
                <span>{state.player.skills.finance}</span>
              </div>
              <div className="stat-item">
                <span>Sales:</span>
                <span>{state.player.skills.sales}</span>
              </div>
              <div className="stat-item">
                <span>Tech:</span>
                <span>{state.player.skills.tech}</span>
              </div>
              <div className="stat-item">
                <span>Health:</span>
                <span>{state.player.health.toFixed(0)}</span>
              </div>
              <div className="stat-item">
                <span>Reputation:</span>
                <span>{state.player.reputation}</span>
              </div>
              <div className="stat-item">
                <span>Burnout Count:</span>
                <span>{state.player.burnoutCount}</span>
              </div>
            </div>
          </div>

          <div className="run-history">
            <h3>Run History</h3>
            <div className="history-stats">
              <div className="history-item">
                <span>Peak Net Worth:</span>
                <span>${state.run.history.maxNetWorth.toFixed(2)}</span>
              </div>
              <div className="history-item">
                <span>Peak Stress:</span>
                <span>{state.run.history.maxStress.toFixed(0)}</span>
              </div>
              <div className="history-item">
                <span>Lowest Energy:</span>
                <span>{state.run.history.minEnergy.toFixed(0)}</span>
              </div>
              <div className="history-item">
                <span>Total Index Return:</span>
                <span
                  className={
                    state.run.history.totalIndexReturnPct >= 0
                      ? "positive"
                      : "negative"
                  }
                >
                  {state.run.history.totalIndexReturnPct >= 0 ? "+" : ""}
                  {state.run.history.totalIndexReturnPct.toFixed(2)}%
                </span>
              </div>
              <div className="history-item">
                <span>Total Spec Return:</span>
                <span
                  className={
                    state.run.history.totalSpecReturnPct >= 0
                      ? "positive"
                      : "negative"
                  }
                >
                  {state.run.history.totalSpecReturnPct >= 0 ? "+" : ""}
                  {state.run.history.totalSpecReturnPct.toFixed(2)}%
                </span>
              </div>
              <div className="history-item">
                <span>Total Bond Return:</span>
                <span
                  className={
                    state.run.history.totalBondReturnPct >= 0
                      ? "positive"
                      : "negative"
                  }
                >
                  {state.run.history.totalBondReturnPct >= 0 ? "+" : ""}
                  {state.run.history.totalBondReturnPct.toFixed(2)}%
                </span>
              </div>
              <div className="history-item">
                <span>Most Profitable Asset:</span>
                <span>
                  {mostProfitable.name} ({mostProfitable.return >= 0 ? "+" : ""}
                  {mostProfitable.return.toFixed(2)}%)
                </span>
              </div>
              <div className="history-item">
                <span>Events Triggered:</span>
                <span>{state.run.eventsTriggered}</span>
              </div>
            </div>
          </div>

          <div className="seed-info">
            <h3>Seed</h3>
            <p className="seed-text">{state.run.seed}</p>
          </div>

          {bestScore && (
            <div className="best-score-info">
              <h3>Overall Best Score</h3>
              <p>${bestScore.bestNetWorth.toFixed(2)}</p>
              <p className="small-text">Seed: {bestScore.bestSeed}</p>
              {stats && (
                <>
                  <p className="small-text">Runs Played: {stats.runsPlayed}</p>
                  <p className="small-text">
                    Average Net Worth: ${stats.averageNetWorth.toFixed(2)}
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        <div className="button-group">
          <button className="btn btn-primary" onClick={onPlayAgain}>
            Play Again
          </button>
          {onReplaySeed && (
            <button className="btn btn-secondary" onClick={onReplaySeed}>
              Replay Same Seed
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
