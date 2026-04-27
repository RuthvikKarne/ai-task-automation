import MainLayout from "../components/MainLayout";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect } from "react";
import { getUserProfile, updateProfile, updatePassword } from "../api/api";

export default function ProfilePage() {
  const { user: authUser } = useAuth();
  const [activeTab, setActiveTab] = useState('Overview');
  const [profile, setProfile] = useState({
    fullName: "",
    designation: "",
    highDensityMode: true,
    emailNotifications: true,
    username: ""
  });
  const [passwordData, setPasswordData] = useState({ currentKey: "", newKey: "", confirmKey: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await getUserProfile();
      setProfile({
        username: data.username,
        fullName: data.fullName || "",
        designation: data.designation || "",
        highDensityMode: data.highDensityMode,
        emailNotifications: data.emailNotifications
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: "", type: "" });
    try {
      await updateProfile(profile);
      setMessage({ text: "Profile updated successfully!", type: "success" });
    } catch (err) {
      setMessage({ text: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newKey !== passwordData.confirmKey) {
      return setMessage({ text: "Passwords do not match", type: "error" });
    }
    setLoading(true);
    setMessage({ text: "", type: "" });
    try {
      await updatePassword({ 
        currentKey: passwordData.currentKey, 
        newKey: passwordData.newKey 
      });
      setMessage({ text: "Security key updated!", type: "success" });
      setPasswordData({ currentKey: "", newKey: "", confirmKey: "" });
    } catch (err) {
      setMessage({ text: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const tabs = ['Overview', 'Security', 'Preferences', 'Integrations'];

  return (
    <MainLayout>
      <div style={{ maxWidth: '900px' }}>
        <header style={{ marginBottom: '40px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: '300', marginBottom: '8px' }}>Profile Settings</h1>
          <p style={{ color: '#525252' }}>Manage your operator credentials and system preferences.</p>
        </header>

        {message.text && (
          <div style={{ 
            marginBottom: '24px', 
            padding: '12px 16px', 
            background: message.type === 'success' ? '#e5f6ed' : '#fff1f1', 
            borderLeft: `4px solid ${message.type === 'success' ? '#198038' : '#da1e28'}`,
            color: message.type === 'success' ? '#198038' : '#da1e28',
            fontSize: '13px',
            fontWeight: '600'
          }}>
            {message.type === 'success' ? '✔ ' : '✖ '} {message.text}
          </div>
        )}

        <div className="task-tabs" style={{ marginBottom: '32px' }}>
          {tabs.map(tab => (
            <div 
              key={tab} 
              className={`tab ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </div>
          ))}
        </div>

        {activeTab === 'Overview' && (
          <div className="section-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
            <form className="task-form-card" onSubmit={handleUpdateProfile}>
              <h3 className="form-header">👤 Basic Information</h3>
              <label>Operator ID (Read-only)</label>
              <input value={profile.username} readOnly style={{ background: '#eee', cursor: 'not-allowed' }} />
              
              <label>Full Name</label>
              <input 
                value={profile.fullName} 
                onChange={e => setProfile({ ...profile, fullName: e.target.value })} 
                placeholder="e.g. Alex Rivera"
              />
              
              <label>Designation</label>
              <input 
                value={profile.designation} 
                onChange={e => setProfile({ ...profile, designation: e.target.value })} 
                placeholder="e.g. Senior Operations Lead"
              />
              
              <button className="btn-primary" disabled={loading} style={{ marginTop: '24px' }}>
                {loading ? 'SAVING...' : 'SAVE CHANGES'}
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}>
                <div style={{ width: '120px', height: '120px', background: '#e0e0e0', borderRadius: '50%', margin: '0 auto 24px', overflow: 'hidden' }}>
                    <img src={`https://ui-avatars.com/api/?name=${profile.username || 'AR'}&size=120&background=161616&color=fff`} alt="Profile" />
                </div>
                <button type="button" className="btn-ghost" style={{ fontSize: '13px', color: '#0f62fe', border: '1px solid #0f62fe', padding: '8px 16px', background: 'transparent' }}>
                    Change Avatar
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Security' && (
          <form className="task-form-card" style={{ maxWidth: '500px' }} onSubmit={handleUpdatePassword}>
            <h3 className="form-header">🛡️ Security Credentials</h3>
            <label>Current Security Key</label>
            <input 
              type="password" 
              required 
              value={passwordData.currentKey}
              onChange={e => setPasswordData({ ...passwordData, currentKey: e.target.value })}
              placeholder="••••••••" 
            />
            <label>New Security Key</label>
            <input 
              type="password" 
              required 
              value={passwordData.newKey}
              onChange={e => setPasswordData({ ...passwordData, newKey: e.target.value })}
              placeholder="••••••••" 
            />
            <label>Confirm New Key</label>
            <input 
              type="password" 
              required 
              value={passwordData.confirmKey}
              onChange={e => setPasswordData({ ...passwordData, confirmKey: e.target.value })}
              placeholder="••••••••" 
            />
            <button className="btn-primary" disabled={loading} style={{ marginTop: '16px', background: '#161616' }}>
              {loading ? 'UPDATING...' : 'UPDATE SECURITY KEY'}
            </button>
          </form>
        )}

        {activeTab === 'Preferences' && (
          <div className="task-form-card">
            <h3 className="form-header">🎡 System Preferences</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '600' }}>High-Density Workspace</div>
                  <div style={{ fontSize: '12px', color: '#525252' }}>Optimize UI for 100vh viewport alignment.</div>
                </div>
                <input 
                   type="checkbox" 
                   checked={profile.highDensityMode}
                   onChange={e => {
                     const updated = { ...profile, highDensityMode: e.target.checked };
                     setProfile(updated);
                     updateProfile(updated);
                   }}
                   style={{ width: '40px', height: '20px', appearance: 'checkbox', margin: 0 }} 
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '600' }}>Email Notifications</div>
                  <div style={{ fontSize: '12px', color: '#525252' }}>Receive automated task assignment alerts.</div>
                </div>
                <input 
                  type="checkbox" 
                  checked={profile.emailNotifications}
                  onChange={e => {
                    const updated = { ...profile, emailNotifications: e.target.checked };
                    setProfile(updated);
                    updateProfile(updated);
                  }}
                  style={{ width: '40px', height: '20px', appearance: 'checkbox', margin: 0 }} 
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
