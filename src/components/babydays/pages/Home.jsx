import Features from "../screens/Features";
import Hero from "../screens/Hero";
import Reviews from "../screens/Reviews";
import Variants from "../screens/Variants";
import Footer from "../screens/Footer";
import Header from "../screens/Header";



function Home() {
  return (
    <>
      <Header />

      <Hero />
      <Features />
      
      <Variants />
      <Reviews />
      <Footer />
    </>
  );
}

export default Home;
