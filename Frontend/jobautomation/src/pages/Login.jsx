import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../api/api";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const token = await loginUser(formData);
      login(token);
      navigate("/");
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return <main className="auth-page">
    <div className="auth-orb auth-orb-one" aria-hidden="true" /><div className="auth-orb auth-orb-two" aria-hidden="true" />
    <section className="auth-card">
      <Link to="/login" className="auth-brand"><span className="brand-mark">w</span><span><strong>workwise</strong><small>TEAM OPERATIONS</small></span></Link>
      <p className="auth-kicker">WELCOME BACK</p>
      <h1>Good to see you.</h1>
      <p className="auth-description">Sign in to pick up where your team left off.</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="login-username">Username</label>
        <input id="login-username" type="text" autoComplete="username" required value={formData.username} onChange={event => setFormData({ ...formData, username: event.target.value })} placeholder="operator_id" />
        <label htmlFor="login-password">Password</label>
        <input id="login-password" type="password" autoComplete="current-password" required value={formData.password} onChange={event => setFormData({ ...formData, password: event.target.value })} placeholder="••••••••" />
        <button type="submit" className="btn-primary auth-submit" disabled={loading}>{loading ? "Signing in…" : "Continue"} <span aria-hidden="true">→</span></button>
      </form>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <p className="auth-switch">New to WorkWise? <Link to="/signup">Create an account</Link></p>\n      <p className="auth-demo-link"><Link to="/demo">Explore the sample workspace</Link></p>
      <div className="auth-footer"><span>Thoughtful tools for focused teams</span><span>WORKWISE AI</span></div>
    </section>
    <aside className="auth-aside"><span className="auth-aside-label">A CLEARER WAY TO WORK</span><h2>Less chasing.<br />More meaningful work.</h2><p>Bring tasks, team capacity, and the next best action into one calm workspace.</p><div className="auth-aside-note"><span>✳</span><span><strong>Built around your team</strong><small>Plan with context. Keep people in control.</small></span></div></aside>
  </main>;
}
