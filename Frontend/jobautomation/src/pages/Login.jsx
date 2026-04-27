import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../api/api";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const token = await loginUser(formData);
      login(token);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center" style={{ minHeight: '100vh', background: '#f4f4f4' }}>
      <div style={{ background: '#ffffff', padding: '32px', width: '100%', maxWidth: '400px', boxShadow: '0 2px 6px rgba(0,0,0,0.1)' }}>
        <h1 style={{ fontSize: '28px', marginBottom: '8px' }}>Log in</h1>
        <p style={{ color: '#525252', marginBottom: '32px' }}>TaskPro Automation System</p>
        
        <form onSubmit={handleSubmit} className="flex flex-col">
          <div style={{ marginBottom: '24px' }}>
            <label>Username</label>
            <input
              type="text"
              required
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              placeholder="operator_id"
            />
          </div>

          <div style={{ marginBottom: '32px' }}>
            <div className="flex justify-between">
              <label>Password</label>
              <span className="btn-ghost" style={{ fontSize: '12px', height: 'auto', cursor: 'pointer' }}>Forgot password?</span>
            </div>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            <span>{loading ? "Logging in..." : "Continue"}</span>
            <span>→</span>
          </button>
        </form>

        {error && (
          <div style={{ marginTop: '16px', background: '#fff1f1', borderLeft: '4px solid #da1e28', padding: '12px', color: '#da1e28', fontSize: '12px' }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: '32px', borderTop: '1px solid #e0e0e0', paddingTop: '16px' }}>
          <p style={{ fontSize: '14px', color: '#525252' }}>
            Don't have an account?{" "}
            <span 
              onClick={() => navigate("/signup")}
              style={{ color: '#0f62fe', cursor: 'pointer', textDecoration: 'underline' }}
            >
              Register now
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
