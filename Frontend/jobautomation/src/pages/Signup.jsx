import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signupUser } from "../api/api";

export default function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", password: "", skills: "", fullName: "", designation: "", managerInviteToken: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async event => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await signupUser(formData);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 1800);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const update = key => event => setFormData(current => ({ ...current, [key]: event.target.value }));

  return <main className="auth-page auth-page-signup">
    <div className="auth-orb auth-orb-one" aria-hidden="true" /><div className="auth-orb auth-orb-two" aria-hidden="true" />
    <section className="auth-card auth-card-wide">
      <Link to="/login" className="auth-brand"><span className="brand-mark">w</span><span><strong>workwise</strong><small>TEAM OPERATIONS</small></span></Link>
      <p className="auth-kicker">GET STARTED</p>
      <h1>Make room for good work.</h1>
      <p className="auth-description">Create your team member profile. Manager access requires an invitation.</p>
      <form onSubmit={handleSubmit} className="signup-grid">
        <div><label htmlFor="signup-username">Operator ID</label><input id="signup-username" type="text" autoComplete="username" required maxLength={80} value={formData.username} onChange={update("username")} placeholder="Choose a username" /></div>
        <div><label htmlFor="signup-name">Full name</label><input id="signup-name" type="text" autoComplete="name" maxLength={120} value={formData.fullName} onChange={update("fullName")} placeholder="Your name" /></div>
        <div><label htmlFor="signup-skills">Skills</label><input id="signup-skills" type="text" maxLength={1000} value={formData.skills} onChange={update("skills")} placeholder="Java, Spring Boot, PostgreSQL" /></div>
        <div><label htmlFor="signup-role">Designation</label><input id="signup-role" type="text" maxLength={120} value={formData.designation} onChange={update("designation")} placeholder="Software Engineer" /></div>
        <div><label htmlFor="signup-password">Security key</label><input id="signup-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={formData.password} onChange={update("password")} placeholder="At least 8 characters" /></div>
        <div><label htmlFor="signup-invite">Manager invitation <span className="label-optional">OPTIONAL</span></label><input id="signup-invite" type="password" autoComplete="off" value={formData.managerInviteToken} onChange={update("managerInviteToken")} placeholder="Invitation token" /></div>
        <button type="submit" className="btn-primary auth-submit signup-submit" disabled={loading || success}>{loading ? "Creating profile…" : success ? "Profile created" : "Create profile"} <span aria-hidden="true">→</span></button>
      </form>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {success && <p className="auth-success" role="status">Your profile is ready. Taking you to sign in…</p>}
      <p className="auth-switch">Already part of WorkWise? <Link to="/login">Sign in</Link></p>
      <div className="auth-footer"><span>Thoughtful tools for focused teams</span><span>WORKWISE AI</span></div>
    </section>
  </main>;
}
