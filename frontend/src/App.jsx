
import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Video, LogOut, Users, Plus, ArrowRight } from "lucide-react";
import api from "./services/api";
import Login from "./pages/Login";
import Register from "./pages/Register";
import MeetingRoom from "./pages/MeetingRoom";

function Dashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [meetings, setMeetings] = useState([]);
    const [title, setTitle] = useState("");
    const [roomId, setRoomId] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const fetchMeetings = async () => {
        try {
            const response = await api.get("/meetings/my");
            setMeetings(response.data.meetings);
        } catch (err) {
            setError(err.response?.data?.message || "Could not load meetings");
        }
    };

    useEffect(() => {
        fetchMeetings();
    }, []);

    const createMeeting = async (e) => {
        e.preventDefault();
        if (!title.trim()) return;

        setLoading(true);
        setError("");

        try {
            const response = await api.post("/meetings/create", { title });
            navigate(`/meeting/${response.data.meeting.room_id}`);
        } catch (err) {
            setError(err.response?.data?.message || "Could not create meeting");
        } finally {
            setLoading(false);
        }
    };

    const joinMeeting = async (e) => {
        e.preventDefault();
        if (!roomId.trim()) return;

        setLoading(true);
        setError("");

        try {
            const response = await api.post("/meetings/join", {
                room_id: roomId.trim()
            });
            navigate(`/meeting/${response.data.meeting.room_id}`);
        } catch (err) {
            setError(err.response?.data?.message || "Could not join meeting");
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <div className="dashboard">
            <nav className="dashboard-nav">
                <h2><Video /> Meetly</h2>
                <div className="nav-user">
                    <span>{user?.name}</span>
                    <button onClick={handleLogout}><LogOut size={18} /> Logout</button>
                </div>
            </nav>

            <main className="dashboard-content">
                <div className="welcome-section">
                    <span className="welcome-tag">YOUR MEETING SPACE</span>
                    <h1>Welcome to Meetly, {user?.name}!</h1>
                    <p>Connect. Collaborate. Communicate.</p>
                </div>

                {error && <div className="auth-error">{error}</div>}

                <div className="dashboard-cards">
                    <div className="dashboard-card">
                        <div className="card-icon"><Plus /></div>
                        <h3>Create Meeting</h3>
                        <p>Start a new meeting and invite others.</p>
                        <form onSubmit={createMeeting}>
                            <input
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                placeholder="Meeting title"
                                required
                            />
                            <button disabled={loading} type="submit">
                                {loading ? "Creating..." : "Create Meeting"}
                            </button>
                        </form>
                    </div>

                    <div className="dashboard-card">
                        <div className="card-icon"><Users /></div>
                        <h3>Join Meeting</h3>
                        <p>Enter a room ID to join an existing meeting.</p>
                        <form onSubmit={joinMeeting}>
                            <input
                                value={roomId}
                                onChange={e => setRoomId(e.target.value)}
                                placeholder="Enter room ID"
                                required
                            />
                            <button disabled={loading} type="submit">
                                {loading ? "Joining..." : "Join Meeting"}
                            </button>
                        </form>
                    </div>
                </div>

                <section className="my-meetings">
                    <h2>My Meetings</h2>

                    {meetings.length === 0 ? (
                        <p className="empty-meetings">No meetings yet. Create your first meeting!</p>
                    ) : (
                        meetings.map(meeting => (
                            <div className="meeting-item" key={meeting.id}>
                                <div>
                                    <h3>{meeting.title}</h3>
                                    <p>Room ID: {meeting.room_id}</p>
                                </div>
                                <button onClick={() => navigate(`/meeting/${meeting.room_id}`)}>
                                    Open <ArrowRight size={17} />
                                </button>
                            </div>
                        ))
                    )}
                </section>

                <p className="dashboard-footer">© 2026 Meetly. Connect without limits.</p>
            </main>
        </div>
    );
}

function ProtectedRoute({ children }) {
    const { user } = useAuth();
    return user ? children : <Navigate to="/login" />;
}

function AppRoutes() {
    const { user } = useAuth();

    return (
        <Routes>
            <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
            <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
            <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/meeting/:roomId" element={<ProtectedRoute><MeetingRoom /></ProtectedRoute>} />
        </Routes>
    );
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <AppRoutes />
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
