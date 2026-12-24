import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ProductCard from "../components/ProductCard";
import "./page-css/BrandPage.css";

const BrandPage = () => {
    const navigate = useNavigate();
    const { brandName } = useParams();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        fetch("http://localhost:5000/api/store-data")
            .then((res) => res.json())
            .then((data) => setProducts(data.products || []))
            .catch((err) => console.error("Failed to load brand products:", err))
            .finally(() => setLoading(false));
    }, []);

    const normalizedParam = (brandName || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "");

    const filteredProducts = products.filter(
        (product) =>
            (product.brand || "")
                .trim()
                .toLowerCase()
                .replace(/\s+/g, "") === normalizedParam
    );

    const realBrandName = filteredProducts[0]?.brand || brandName || "Brand";

    return (
        <div>
            <Header />
            <div className="brand-page">
                <div className="brand-hero">
                    <button
                        className="back-btn"
                        onClick={() => navigate("/Brands")}
                    >
                        ← Back To Brands
                    </button>
                    <h1>{realBrandName}</h1>
                    <p>Discover products from {realBrandName}</p>
                </div>

                <div className="brand-products">
                    {loading ? (
                        <p>Loading products...</p>
                    ) : filteredProducts.length > 0 ? (
                        filteredProducts.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                            />
                        ))
                    ) : (
                        <p>No products found for {realBrandName}.</p>
                    )}
                </div>
            </div>

            <Footer />
        </div>
    );
};

export default BrandPage;