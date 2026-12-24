import "./page-css/Contact.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useState } from "react";

const Contact = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");

    const sendMessage = async () => {
        if (!name || !email || !subject || !message) {
            alert("Please fill all fields.");
            return;
        }

        try {
            const res = await fetch("http://localhost:5000/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, subject, message }),
            });

            const data = await res.json();

            if (!res.ok) {
                alert(data.error || "Failed to send message.");
                return;
            }

            alert("Message sent successfully!");
            setName("");
            setEmail("");
            setSubject("");
            setMessage("");
        } catch (err) {
            console.error("Contact error:", err);
            alert("Could not connect to server.");
        }
    };

    return (
        <div>
            <Header />
            <div className="contact-container">
                <h1>Contact Us</h1>
                <p>We'd love to hear from you</p>
                <form className="contact-form">
                    <input
                        type="text"
                        placeholder="Full Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />

                    <input
                        type="email"
                        placeholder="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <input
                        type="text"
                        placeholder="Subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                    />

                    <textarea
                        placeholder="Your Message..."
                        rows="5"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                    ></textarea>

                    <button
                        type="button"
                        onClick={sendMessage}
                    >
                        Send Message
                    </button>
                </form>

                <div className="contact-info">
                    <p>
                        Phone:
                        <a href="tel:+96170123456">
                            +961 71 786 418
                        </a>
                    </p>

                    <p>
                        Email:
                        <a href="mailto:rosiquebeauty@gmail.com">
                            rosiquebeauty@gmail.com
                        </a>
                    </p>
                </div>
            </div>
            <Footer />
        </div>
    );
};

export default Contact;