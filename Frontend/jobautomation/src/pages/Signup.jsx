import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signupUser } from "../api/api";

export default function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", password: "", skills: "", fullName: "", designation: "", managerInviteToken: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await signupUser(formData);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center" style={{ minHeight: '100vh', background: '#f4f4f4' }}>
      <div style={{ background: '#ffffff', padding: '32px', width: '100%', maxWidth: '400px', boxShadow: '0 2px 6px rgba(0,0,0,0.1)' }}>
        <h1 style={{ fontSize: '28px', marginBottom: '8px' }}>Register</h1>
        <p style={{ color: '#525252', marginBottom: '32px' }}>Create a team member profile. Manager access requires an invitation.</p>
        
        <form onSubmit={handleSubmit} className="flex flex-col">
          <div style={{ marginBottom: '24px' }}>
            <label>Operator ID</label>
            <input
              type="text"
              required
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              placeholder="new_operator_id"
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label>Full name</label>
            <input
              type="text"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              placeholder="Your name"
              maxLength={120}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label>Skills (comma separated)</label>
            <input
              type="text"
              value={formData.skills}
              onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
              placeholder="Java, Spring Boot, PostgreSQL"
              maxLength={1000}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label>Designation</label>
            <input
              type="text"
              value={formData.designation}
              onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
              placeholder="Software Engineer"
              maxLength={120}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label>Security Key</label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="At least 8 characters"
              minLength={8}
              maxLength={72}
            />
          </div>

          <div style={{ marginBottom: '32px' }}>
            <label>Manager invitation (optional)</label>
            <input
              type="password"
              autoComplete="off"
              value={formData.managerInviteToken}
              onChange={(e) => setFormData({ ...formData, managerInviteToken: e.target.value })}
              placeholder="Invitation token"
            />
          </div>

          <button 
            type="submit"
            className="btn btn-primary"
            disabled={loading || success}
          >
            <span>{loading ? "Processing..." : success ? "Unit Registered" : "Register Unit"}</span>
            <span>→</span>
          </button>
        </form>

        {error && (
          <div style={{ marginTop: '16px', background: '#fff1f1', borderLeft: '4px solid #da1e28', padding: '12px', color: '#da1e28', fontSize: '12px' }}>
            {error}
          </div>
        )}
        {success && (
          <div style={{ marginTop: '16px', background: '#e5f6ed', borderLeft: '4px solid #198038', padding: '12px', color: '#198038', fontSize: '12px' }}>
            Registration successful. Redirecting to access terminal...
          </div>
        )}

        <div style={{ marginTop: '32px', borderTop: '1px solid #e0e0e0', paddingTop: '16px' }}>
          <p style={{ fontSize: '14px', color: '#525252' }}>
            Already registered?{" "}
            <span 
              onClick={() => navigate("/login")}
              style={{ color: '#0f62fe', cursor: 'pointer', textDecoration: 'underline' }}
            >
              Log in
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
