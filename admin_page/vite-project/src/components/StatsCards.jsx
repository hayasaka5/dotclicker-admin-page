import styles from './StatsCards.module.scss';

const StatsCards = ({ statistics }) => {
  const cards = [
    {
      title: 'Total Games',
      value: statistics.totalGames || 0,
      color: '#CD3535'
    },
    {
      title: 'Total Players',
      value: statistics.totalPlayers || 0,
      color: '#D9D9D9'
    },
    {
      title: 'Total Sessions',
      value: statistics.totalSessions || 0,
      color: '#CD3535'
    }
  ];

  return (
    <div className={styles.statsCards}>
      {cards.map((card, index) => (
        <div key={index} className={styles.card} style={{ borderColor: card.color }}>
          <h3 className={styles.title}>{card.title}</h3>
          <p className={styles.value} style={{ color: card.color }}>{card.value}</p>
        </div>
      ))}
    </div>
  );
};

export default StatsCards;

