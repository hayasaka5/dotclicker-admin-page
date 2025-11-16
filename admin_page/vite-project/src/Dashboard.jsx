import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { statisticsAPI } from './api';
import { useNavigate, Link } from 'react-router-dom';
import styles from './Dashboard.module.scss';
import StatsCards from './components/StatsCards';
import Charts from './components/Charts';
import RecentGames from './components/RecentGames';
import TopPlayers from './components/TopPlayers';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStatistics();
    const interval = setInterval(loadStatistics, 30000); // Обновление каждые 30 секунд
    return () => clearInterval(interval);
  }, []);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      const response = await statisticsAPI.getStatistics();
      setStatistics(response.data.data);
      setError('');
    } catch (err) {
      setError('Failed to load statistics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading && !statistics) {
    return (
      <div className={styles.dashboard}>
        <div className={styles.loading}>Loading...</div>
      </div>
    );
  }

  if (error && !statistics) {
    return (
      <div className={styles.dashboard}>
        <div className={styles.error}>{error}</div>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <h1 className={styles.logo}>DotClicker Admin</h1>
        <div className={styles.userInfo}>
          {user?.role === 'super_admin' && (
            <Link to="/admins" className={styles.adminLink}>
              Admin Management
            </Link>
          )}
          <button onClick={loadStatistics} className={styles.refreshButton} disabled={loading}>
            {loading ? 'Refreshing...' : '🔄 Refresh'}
          </button>
          <span className={styles.userEmail}>{user?.email}</span>
          <span className={styles.userRole}>{user?.role === 'super_admin' ? 'Super Admin' : 'Admin'}</span>
          <button onClick={handleLogout} className={styles.logoutButton}>
            Logout
          </button>
        </div>
      </header>

      <main className={styles.main}>
        {statistics && (
          <>
            <StatsCards statistics={statistics} />
            <div className={styles.chartsSection}>
              <Charts statistics={statistics} />
            </div>
            <div className={styles.tablesSection}>
              <TopPlayers players={statistics.topPlayers} />
              <RecentGames games={statistics.recentGames} />
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;

