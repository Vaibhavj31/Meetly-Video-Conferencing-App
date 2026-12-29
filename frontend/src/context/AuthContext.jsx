
import { createContext, useContext, useState } from "react";
import api from "../services/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem("meetly_user");
        return saved ? JSON.parse(saved) : null;
    });

    const login = async (email, password) => {
        const response = await api.post("/auth/login", { email, password });
        localStorage.setItem("meetly_token", response.data.token);
        localStorage.setItem("meetly_user", JSON.stringify(response.data.user));
        setUser(response.data.user);
        return response.data;
    };

    const register = async (name, email, password) => {
        const response = await api.post("/auth/register", { name, email, password });
        localStorage.setItem("meetly_token", response.data.token);
        localStorage.setItem("meetly_user", JSON.stringify(response.data.user));
        setUser(response.data.user);
        return response.data;
    };

    const logout = () => {
        localStorage.removeItem("meetly_token");
        localStorage.removeItem("meetly_user");
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
