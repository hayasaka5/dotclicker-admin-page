import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import styles from './Charts.module.scss';

const COLORS = ['#CD3535', '#D9D9D9', '#1E2320', '#8B4513', '#FFA500'];

const Charts = ({ statistics }) => {
  const browserData = (statistics.browsers || []).slice(0, 5).map(b => ({
    name: b.browser,
    value: b.count
  }));

  const deviceData = (statistics.devices || []).map(d => ({
    name: d.device_type,
    value: d.count
  }));

  const countryData = (statistics.countries || []).slice(0, 10).map(c => ({
    name: c.country,
    value: c.count
  }));

  const osData = (statistics.osStats || []).slice(0, 5).map(o => ({
    name: o.os,
    value: o.count
  }));

  return (
    <div className={styles.charts}>
      <div className={styles.chartCard}>
        <h3 className={styles.chartTitle}>Browsers</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={browserData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {browserData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className={styles.chartCard}>
        <h3 className={styles.chartTitle}>Devices</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={deviceData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {deviceData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className={styles.chartCard}>
        <h3 className={styles.chartTitle}>Countries</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={countryData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="value" fill="#CD3535" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className={styles.chartCard}>
        <h3 className={styles.chartTitle}>Operating Systems</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={osData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="value" fill="#D9D9D9" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default Charts;

