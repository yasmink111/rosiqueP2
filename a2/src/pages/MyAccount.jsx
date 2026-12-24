import Header from "../components/Header";
import Footer from "../components/Footer";
import "./page-css/MyAccount.css";
import AccountBox from "../components/Account-boc";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../Context/AuthContext";

const MyAccount = () => {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const displayName = user?.name || user?.NAME || "";

    function handleLogout() {
        logout();
        alert("Logged out successfully.");
        navigate("/login");
    }

    function goToCheckout() {
        if (!user) {
            alert("Please login before checkout.");
            navigate("/login");
            return;
        }

        navigate("/checkout");
    }

    return (
        <div className="account-page">
            <Header />

            <div className="account-container">
                <h1>My Account</h1>

                <p className="welcome-text">
                    {user
                        ? `Welcome back, ${displayName}`
                        : "Welcome Guest"}
                </p>

                {user && (
                    <div className="account-details">
                        <p>
                            <strong>Name:</strong> {displayName}
                        </p>

                        <p>
                            <strong>Email:</strong> {user.email}
                        </p>
                    </div>
                )}

                <div className="account-boxes">
                    <div onClick={goToCheckout}>
                        <AccountBox
                            text="Checkout"
                            info="Complete your order"
                        />
                    </div>

                    <div onClick={() => navigate("/")}>
                        <AccountBox
                            text="Continue Shopping"
                            info="Explore more products"
                        />
                    </div>

                    <div
                        onClick={() =>
                            user
                                ? handleLogout()
                                : navigate("/login")
                        }
                    >
                        <AccountBox
                            text={user ? "Logout" : "Login"}
                            info={
                                user
                                    ? "Sign out of your account"
                                    : "Access your account"
                            }
                        />
                    </div>
                    {user && (
                        <div onClick={() => navigate("/dashboard")}>
                            <AccountBox
                                text="My Dashboard"
                                info="Edit phone & view order history"
                            />
                        </div>
                    )}

                    {user?.role === "admin" && (
                        <div onClick={() => navigate("/admin")}>
                            <AccountBox
                                text="Admin Dashboard"
                                info="Manage orders, stats & messages"
                            />
                        </div>
                    )}
                </div>
            </div>

            <Footer />
        </div>
    );
};

export default MyAccount;