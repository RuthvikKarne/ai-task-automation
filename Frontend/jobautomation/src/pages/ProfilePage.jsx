import MainLayout from "../components/MainLayout";
import { useState, useEffect, useCallback } from "react";
import { clearAvailability, getAvailability, getUserProfile, saveAvailability, updateProfile, updatePassword } from "../api/api";

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [profile, setProfile] = useState({
    fullName: "",
    designation: "",
    skills: "",
    weeklyCapacityHours: 40,
    highDensityMode: true,
    emailNotifications: true,
    username: ""
  });
  const [passwordData, setPasswordData] = useState({ currentKey: "", newKey: "", confirmKey: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [availability, setAvailability] = useState([]);
  const [availabilityDate, setAvailabilityDate] = useState("");
  const [availabilityHours, setAvailabilityHours] = useState(8);
  const [availabilityError, setAvailabilityError] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      const data = await getUserProfile();
      setProfile({
        username: data.username,
        fullName: data.fullName || "",
        designation: data.designation || "",
        skills: data.skills || "",
        weeklyCapacityHours: data.weeklyCapacityHours || 40,
        highDensityMode: data.highDensityMode,
        emailNotifications: data.emailNotifications
      });
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProfile();
  }, [loadProfile]);

  const loadAvailability = useCallback(async () => {
    try { setAvailability(await getAvailability()); }
    catch (err) { setAvailabilityError(err.message); }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAvailability();
  }, [loadAvailability]);

  const handleSaveAvailability = async (event) => {
    event.preventDefault();
    setAvailabilityError("");
    try {
      setAvailability(await saveAvailability({ date: availabilityDate, availableHours: Number(availabilityHours) }));
      setAvailabilityDate("");
    } catch (err) { setAvailabilityError(err.message); }
  };

  const handleClearAvailability = async (date) => {
    try {
      await clearAvailability(date);
      setAvailability(current => current.filter(day => day.date !== date));
    } catch (err) { setAvailabilityError(err.message); }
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

  const handlePreferenceChange = async (key, value) => {
    const updated = { ...profile, [key]: value };
    setProfile(updated);
    if (key === "highDensityMode") document.body.dataset.density = value ? "compact" : "comfortable";
    setMessage({ text: "", type: "" });
    try {
      await updateProfile(updated);
      setMessage({ text: "Preference saved.", type: "success" });
    } catch (err) {
      setProfile(current => ({ ...current, [key]: profile[key] }));
      if (key === "highDensityMode") document.body.dataset.density = profile[key] ? "compact" : "comfortable";
      setMessage({ text: err.message, type: "error" });
    }
  };

  const tabs = ['Overview', 'Security', 'Preferences'];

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

        <div className="task-tabs" role="tablist" aria-label="Profile settings" style={{ marginBottom: '32px' }}>
          {tabs.map(tab => (
            <button type="button" role="tab" aria-selected={activeTab === tab}
              key={tab} 
              className={`tab ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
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

              <label>Skills (comma separated)</label>
              <input
                value={profile.skills}
                onChange={e => setProfile({ ...profile, skills: e.target.value })}
                placeholder="Java, Spring Boot, PostgreSQL"
                maxLength={1000}
              />

              <label>Weekly capacity (hours)</label>
              <input
                type="number"
                min="1"
                max="80"
                value={profile.weeklyCapacityHours}
                onChange={e => setProfile({ ...profile, weeklyCapacityHours: Number(e.target.value) })}
                required
              />
              
              <button className="btn-primary" disabled={loading} style={{ marginTop: '24px' }}>
                {loading ? 'SAVING...' : 'SAVE CHANGES'}
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}>
                <div aria-label="Profile initials" style={{ width: '120px', height: '120px', background: '#161616', color: '#fff', borderRadius: '50%', margin: '0 auto 24px', display: 'grid', placeItems: 'center', fontSize: '36px' }}>
                    {(profile.fullName || profile.username || 'U').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <span style={{ color: '#525252', fontSize: 13 }}>Profile image upload is not available.</span>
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
              minLength={8}
              maxLength={72}
            />
            <label>Confirm New Key</label>
            <input 
              type="password" 
              required 
              value={passwordData.confirmKey}
              onChange={e => setPasswordData({ ...passwordData, confirmKey: e.target.value })}
              placeholder="••••••••" 
              minLength={8}
              maxLength={72}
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
                   type="checkbox" aria-label="Email Notifications" aria-label="High-Density Workspace" 
                   checked={profile.highDensityMode}
                   onChange={e => handlePreferenceChange("highDensityMode", e.target.checked)}
                   style={{ width: '40px', height: '20px', appearance: 'checkbox', margin: 0 }} 
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '600' }}>Email Notifications</div>
                  <div style={{ fontSize: '12px', color: '#525252' }}>Save your preference. Email delivery needs a workspace provider setup.</div>
                </div>
                <input 
                  type="checkbox" 
                  checked={profile.emailNotifications}
                  onChange={e => handlePreferenceChange("emailNotifications", e.target.checked)}
                  style={{ width: '40px', height: '20px', appearance: 'checkbox', margin: 0 }} 
                />
              </div>
            </div>
            <section style={{ marginTop: '28px', borderTop: '1px solid #e0e0e0', paddingTop: '20px' }}>
              <h4>Daily availability overrides</h4>
              <p style={{ fontSize: '12px', color: '#525252' }}>Set weekday hours for the next 90 days. Unlisted days use your weekly capacity estimate.</p>
              <form onSubmit={handleSaveAvailability} style={{ display: 'flex', gap: '12px', alignItems: 'end', flexWrap: 'wrap' }}>
                <div><label htmlFor="availability-date">Date</label><input id="availability-date" type="date" required value={availabilityDate} onChange={event => setAvailabilityDate(event.target.value)} /></div>
                <div><label htmlFor="availability-hours">Available hours (0–24)</label><input id="availability-hours" type="number" min="0" max="24" required value={availabilityHours} onChange={event => setAvailabilityHours(event.target.value)} /></div>
                <button className="btn-primary" type="submit">Save day</button>
              </form>
              {availabilityError && <p role="alert" style={{ color: '#da1e28' }}>{availabilityError}</p>}
              {availability.length === 0 ? <p style={{ fontSize: '12px', color: '#8d8d8d' }}>No overrides; weekly capacity is used.</p> : availability.map(day => (
                <div key={day.date} className="activity-row"><span>{day.date} · {day.availableHours} available hour(s)</span><button className="btn-ghost" type="button" onClick={() => handleClearAvailability(day.date)}>Reset</button></div>
              ))}
            </section>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
