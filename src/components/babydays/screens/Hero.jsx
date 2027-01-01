
import React from "react";

const Hero = () => {
  return (
    <section
      className="relative w-full min-h-[420px] sm:min-h-[480px] lg:min-h-[560px] 
      flex items-center overflow-hidden bg-[#d9f0eb] bg-cover bg-center"
      style={{
        backgroundImage: "url('/hero-bg.png')",
      }}
    >
      {/* Content */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12">
        <div className="max-w-xl">

          <h1 className="text-3xl sm:text-4xl lg:text-5xl 
            font-extrabold text-white leading-tight w-[70%]">
            Meet the Future of Diapering!
            <br />
            Comfort. Savings. Sustainability.
          </h1>

          <p className="hidden sm:block mt-4 text-lg 
            text-white font-medium">
            Premium Adjustable Reusable Diapers for Babies 1-3 Years.
          </p>

          {/* Features */}
          <div className="hidden sm:grid grid-cols-2 gap-x-3 gap-y-3 mt-6 
            text-xs sm:text-sm text-gray-800">

            <div className="flex items-center gap-2">
              <span>🌿</span>
              <span>Washable up to 200 Times</span>
            </div>

            <div className="flex items-center gap-2">
              <span>✨</span>
              <span>Adjustable Snug Fit</span>
            </div>

            <div className="flex items-center gap-2">
              <span>💰</span>
              <span>Save up to ₹5000 Per Year</span>
            </div>

            <div className="flex items-center gap-2">
              <span>🍃</span>
              <span>Hypoallergenic & Rash-Free</span>
            </div>

          </div>

          {/* Buttons */}
          <div className="mt-7 flex flex-col items-start gap-4">

            <a
              href="/shop"
              className="inline-flex items-center justify-center
              bg-[#e99583] hover:bg-[#dc806e] text-white
              font-semibold text-sm px-7 py-3 rounded-full
              transition-all duration-300 hover:scale-105"
            >
              SHOP NOW AT ₹899/-
            </a>

            <a
              href="/shop"
              className="hidden sm:block text-sm font-semibold text-gray-900
              underline underline-offset-4 hover:text-[#dc806e]
              transition-colors"
            >
              View All Designs →
            </a>

          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
