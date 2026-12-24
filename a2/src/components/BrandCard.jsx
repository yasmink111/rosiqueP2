import { useEffect, useState } from "react";
import "./comp-css/BrandCard.css";
import { useNavigate } from "react-router-dom";
import Button from "./Button";

const BrandCard = () => {
    const navigate = useNavigate();
    const [brandCards, setBrandCards] = useState([]);

    useEffect(() => {
        fetch("http://localhost:5000/api/store-data")
            .then((res) => res.json())
            .then((data) => setBrandCards(data.brands || []))
            .catch((err) => console.error("Failed to load brand cards:", err));
    }, []);

    return (
        <>
            {brandCards.map((card, index) => {
                const rawName =
                    card.name ??
                    card.NAME ??
                    card.brand ??
                    card.brand_name ??
                    card.title ??
                    "";
                const brandLabel = String(rawName).trim();
                const slug = brandLabel.toLowerCase().replace(/\s+/g, "");

                return (
                    <div
                        className="brand-card"
                        key={card.id ?? index}
                        style={{
                            backgroundColor: card.bgcolor,
                        }}
                    >
                        <img
                            src={`${process.env.PUBLIC_URL}${card.image}`}
                            alt={brandLabel || "Brand"}
                            onError={() => {
                                console.warn("Image failed to load:", card.image);
                            }}
                        />
                        <div className="BC-info">
                            <h3>{brandLabel}</h3>
                            <p>{card.description}</p>
                            <div className="BC-btn">
                                <Button
                                    text={"View Brand"}
                                    bgcolor={card.bgcolor}
                                    tcolor={"#800020"}
                                    onClick={() => {
                                        if (!slug) {
                                            console.warn(
                                                "Missing brand name on card:",
                                                card
                                            );
                                            return;
                                        }
                                        navigate(`/brands/${slug}`);
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                );
            })}
        </>
    );
};

export default BrandCard;