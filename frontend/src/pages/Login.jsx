
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Video, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await login(email, password);
            navigate("/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit}>
                <div className="auth-logo"><Video size={30} /></div>
                <h1>Welcome back</h1>
                <p>Sign in to continue to Meetly</p>

                {error && <div className="auth-error">{error}</div>}

                <label>Email Address</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" required />

                <label>Password</label>
                <div className="password-field">
                    <input type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                </div>

                <button className="auth-submit" disabled={loading}>
                    {loading ? "Signing in..." : "Sign In"}
                </button>

                <div className="auth-switch">
                    Don't have an account? <Link to="/register">Create one</Link>
                </div>
            </form>
        </div>
    );
}

export default Login;
