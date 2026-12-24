import { useEffect, useState } from "react";
import "./page-css/OnSale.css";
import OnSaleCard from "../components/OnSaleCard";
import Header from "../components/Header";
import Footer from "../components/Footer";

const OnSale = () => {
    const [saleProducts, setSaleProducts] = useState([]);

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
                            sp !== null &&
                            sp !== undefined &&
                            sp !== "" &&
                            Number(sp) > 0
                        );
                    });
                setSaleProducts(onSale);
            })
            .catch((err) => console.error("Failed to load sale products:", err));
    }, []);

    return (
        <div>
            <Header />
            <h1 className="titles">On Sale</h1>

            <div className="scroll-poster">
                <OnSaleCard products={saleProducts} />
            </div>

            <Footer />
        </div>
    );
};

export default OnSale;