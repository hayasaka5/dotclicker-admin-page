import styles from './RecentGames.module.scss';

const RecentGames = ({ games }) => {
  if (!games || games.length === 0) {
    return (
      <div className={styles.container}>
        <h3 className={styles.title}>Recent Games</h3>
        <div className={styles.empty}>No data</div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US');
  };

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Recent Games</h3>
      <div className={styles.table}>
        <div className={styles.header}>
          <div className={styles.cell}>Room ID</div>
          <div className={styles.cell}>Mode</div>
          <div className={styles.cell}>Players</div>
          <div className={styles.cell}>Created</div>
        </div>
        {games.map((game, index) => (
          <div key={index} className={styles.row}>
            <div className={styles.cell}>{game.room_id}</div>
            <div className={styles.cell}>{game.game_mode}</div>
            <div className={styles.cell}>{game.players_count || game.player_count}</div>
            <div className={styles.cell}>{formatDate(game.created_at)}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentGames;

