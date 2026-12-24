import "./page-css/Login.css";

import Header from "../components/Header";
import Footer from "../components/Footer";
import Button from "../components/Button";

import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../Context/AuthContext";

const Login = () => {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleLogin(e) {
        if (e) e.preventDefault();

        const trimmedEmail = email.trim();
        if (!trimmedEmail || !password) {
            alert("Please fill all fields.");
            return;
        }

        if (submitting) return;
        setSubmitting(true);

        try {
            const res = await fetch("http://localhost:5000/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: trimmedEmail, password }),
            });

            const text = await res.text();
            let data = {};
            try {
                data = text ? JSON.parse(text) : {};
            } catch {
                console.error("Non-JSON response from /api/login:", text);
            }

            console.log("Login response:", res.status, data);

            if (!res.ok) {
                alert(data.error || "Account does not exist or wrong password.");
                return;
            }

            if (!data.user) {
                alert("Login succeeded, but user data was missing.");
                return;
            }

            login(data.user);
            alert("Login successful ✨");
            navigate("/");
        } catch (err) {
            console.error("Login error:", err);
            alert("Could not connect to server.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div>
            <Header />

            <div className="login-container">
                <h1>Welcome Back</h1>

                <p>Login to your account</p>

                <form className="login-form" onSubmit={handleLogin}>
                    <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    <Button
                        text={submitting ? "Logging in..." : "Login"}
                        bgcolor="#800020"
                        tcolor="white"
                        onClick={handleLogin}
                    />
                </form>

                <p className="option">
                    Don’t have an account?

                    <span onClick={() => navigate("/register")}>
                        Register
                    </span>
                </p>
            </div>

            <Footer />
        </div>
    );
};

export default Login;