
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Video } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await register(name, email, password);
            navigate("/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit}>
                <div className="auth-logo"><Video size={30} /></div>
                <h1>Create your account</h1>
                <p>Start connecting with people on Meetly</p>

                {error && <div className="auth-error">{error}</div>}

                <label>Full Name</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name" required />

                <label>Email Address</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" required />

                <label>Password</label>
                <input type="password" minLength="6" value={password} onChange={e => setPassword(e.target.value)} placeholder="Create a password" required />

                <button className="auth-submit" disabled={loading}>
                    {loading ? "Creating account..." : "Create Account"}
                </button>

                <div className="auth-switch">
                    Already have an account? <Link to="/login">Sign In</Link>
                </div>
            </form>
        </div>
    );
}

export default Register;
