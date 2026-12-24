import { useEffect, useState } from "react";
import Footer from "../components/Footer";
import Header from "../components/Header";
import Button from "../components/Button";
import "./page-css/Home.css";
import BrandCard from "../components/BrandCard";
import OnSaleCard from "../components/OnSaleCard";
import { useNavigate } from "react-router-dom";

const Home = () => {
    const navigate = useNavigate();
    const [saleProducts, setSaleProducts] = useState([]);
    const [buyMoreProducts, setBuyMoreProducts] = useState([]);

    useEffect(() => {
        fetch("http://localhost:5000/api/store-data")
            .then((res) => res.json())
            .then((data) => {
                const allProducts = data.products || [];
                const onSale =
                    data.saleProducts ||
                    allProducts.filter((item) => {
                        const sp = item.sale_price ?? item.salePrice;
                        return (
                            sp !== null && sp !== undefined && Number(sp) > 0
                        );
                    });
                const buyMore =
                    data.buyMoreProducts ||
                    allProducts.filter((item) => item.buyMore || item.isBuyMore);

                setSaleProducts(onSale);
                setBuyMoreProducts(buyMore);
            })
            .catch((err) =>
                console.error("Failed to load home store data:", err)
            );
    }, []);

    return (
        <div>
            <Header />

            <div className="scroll-poster">
                <BrandCard />
            </div>

            <div className="view-all">
                <h3>We've got it all!</h3>
                <p>
                    Explore over 50 known brands from all over the globe. From
                    perfumes and makeup to skincare and hair products, discover
                    your next beauty favorite today.
                </p>

                <Button
                    text={"View all Brands"}
                    bgcolor={"#800020"}
                    tcolor={"#ffff"}
                    onClick={() => navigate("/Brands")}
                />
            </div>

            <h2 className="titles">On Sale</h2>
            <div className="scroll-poster">
                <OnSaleCard products={saleProducts} />
            </div>

            <div className="bttn">
                <Button
                    text={"View all Items"}
                    bgcolor={"#800020"}
                    tcolor={"#ffff"}
                    onClick={() => navigate("/OnSale")}
                />
            </div>

            <h2 className="titles">Buy More, Pay Less</h2>
            <div className="scroll-poster">
                <OnSaleCard products={buyMoreProducts} />
            </div>

            <Footer />
        </div>
    );
};

export default Home;