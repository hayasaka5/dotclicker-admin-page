import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { adminsAPI } from './api';
import { Link } from 'react-router-dom';
import styles from './AdminManagement.module.scss';

const AdminManagement = () => {
  const { user } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '', role: 'admin' });

  useEffect(() => {
    if (user?.role === 'super_admin') {
      loadAdmins();
    }
  }, [user]);

  const loadAdmins = async () => {
    try {
      const response = await adminsAPI.getAdmins();
      setAdmins(response.data.data);
      setError('');
    } catch (err) {
      setError('Failed to load admin list');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    setError('');

    try {
      await adminsAPI.createAdmin(formData.email, formData.password, formData.role);
      setFormData({ email: '', password: '', role: 'admin' });
      setShowAddForm(false);
      loadAdmins();
    } catch (err) {
      setError(err.response?.data?.message || 'Error creating admin');
    }
  };

  const handleDeleteAdmin = async (id) => {
    if (!window.confirm('Are you sure you want to delete this admin?')) {
      return;
    }

    try {
      await adminsAPI.deleteAdmin(id);
      loadAdmins();
    } catch (err) {
      setError(err.response?.data?.message || 'Error deleting admin');
    }
  };

  if (user?.role !== 'super_admin') {
    return (
      <div className={styles.container}>
        <div className={styles.error}>You don't have permission to access this page</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <Link to="/dashboard" className={styles.backLink}>← Back to Dashboard</Link>
          <h2 className={styles.title}>Admin Management</h2>
        </div>
        <button onClick={() => setShowAddForm(!showAddForm)} className={styles.addButton}>
          {showAddForm ? 'Cancel' : '+ Add Admin'}
        </button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {showAddForm && (
        <form onSubmit={handleAddAdmin} className={styles.form}>
          <div className={styles.inputGroup}>
            <label>Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              placeholder="admin@example.com"
            />
          </div>
          <div className={styles.inputGroup}>
            <label>Password</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              placeholder="••••••••"
            />
          </div>
          <div className={styles.inputGroup}>
            <label>Role</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="admin">Admin</option>
            </select>
          </div>
          <button type="submit" className={styles.submitButton}>Create</button>
        </form>
      )}

      <div className={styles.table}>
        <div className={styles.headerRow}>
          <div className={styles.cell}>Email</div>
          <div className={styles.cell}>Role</div>
          <div className={styles.cell}>Created</div>
          <div className={styles.cell}>Actions</div>
        </div>
        {admins.map((admin) => (
          <div key={admin.id} className={styles.row}>
            <div className={styles.cell}>{admin.email}</div>
            <div className={styles.cell}>
              <span className={admin.role === 'super_admin' ? styles.superAdmin : styles.admin}>
                {admin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
              </span>
            </div>
            <div className={styles.cell}>
              {new Date(admin.created_at).toLocaleDateString('en-US')}
            </div>
            <div className={styles.cell}>
              {admin.role !== 'super_admin' && admin.id !== user.id && (
                <button
                  onClick={() => handleDeleteAdmin(admin.id)}
                  className={styles.deleteButton}
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminManagement;

