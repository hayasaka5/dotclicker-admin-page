import styles from './TopPlayers.module.scss';

const TopPlayers = ({ players }) => {
  if (!players || players.length === 0) {
    return (
      <div className={styles.container}>
        <h3 className={styles.title}>Top Players</h3>
        <div className={styles.empty}>No data</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Top Players</h3>
      <div className={styles.table}>
        <div className={styles.header}>
          <div className={styles.cell}>Player</div>
          <div className={styles.cell}>Max Score</div>
          <div className={styles.cell}>Avg Score</div>
          <div className={styles.cell}>Games</div>
        </div>
        {players.map((player, index) => (
          <div key={index} className={styles.row}>
            <div className={styles.cell}>{player.player_name}</div>
            <div className={styles.cell}>{Math.round(player.max_score)}</div>
            <div className={styles.cell}>{Math.round(player.avg_score)}</div>
            <div className={styles.cell}>{player.games_played}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TopPlayers;

