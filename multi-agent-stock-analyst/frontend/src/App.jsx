import { useCallback, useState } from "react";

import Register from "./pages/Register";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard";
import Landing from "./pages/Landing";
import FinancialAssistant from "./components/FinancialAssistant";

function App() {
    const [token, setToken] = useState(null);
    const [user, setUser] = useState(null);
    const [page, setPage] = useState("welcome");
    const [dashboardCompany, setDashboardCompany] = useState(null);

    const handleLogin = (accessToken, userData) => {
        setToken(accessToken);
        setUser(userData);
    };

    const handleLogout = useCallback(() => {
        setToken(null);
        setUser(null);
        setPage("welcome");
    }, []);

    // Show dashboard after successful login
    if (token && user) {
        return (
            <>
                <Dashboard
                    token={token}
                    onLogout={handleLogout}
                    onCompanySelected={setDashboardCompany}
                />

                <FinancialAssistant
                    dashboardCompany={dashboardCompany}
                />
            </>
        );
    }

    // Login and registration navigation
    if (page === "Login") {
        return (
            <Login
                onLogin={handleLogin}
                onBack={() => setPage("welcome")}
            />
        );
    }

    if (page === "Register") {
        return (
            <Register
                onLogin={handleLogin}
                onBack={() => setPage("welcome")}
            />
        );
    }

    // Landing / welcome page
    return (
        <Landing
            onLogin={() => setPage("Login")}
            onSignup={() => setPage("Register")}
        />
    );
}

export default App;
