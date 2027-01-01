
const features = [
  {
    title: "Gentle on Skin",
    image: "/1.png",
  },
  {
    title: "Leak-Proof Protection",
    image: "/2.png",
  },
  {
    title: "Adjustable Fit (1-3Y)",
    image: "/4.png",
  },
  {
    title: "Eco-Friendly",

    image: "/3.png",
  },
];

export default function Features() {
  return (
    <section className="w-full bg-[#faf9f2] px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-5xl">

        {/* Heading */}
        <h2 className="mb-7 text-center text-xl font-bold tracking-tight text-[#29251f] sm:text-2xl">
          Why Babydays Diapers?
        </h2>

        {/* Features */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4 sm:gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="flex flex-col items-center text-center"
            >
              {/* Icon */}
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full sm:h-20 sm:w-20">
                <img
                  src={feature.image}
                  alt={feature.title}
                  className="h-full w-full object-contain  rounded-full"
                  loading="lazy"
                />
              </div>

              {/* Title */}
              <h3 className="text-xs font-medium leading-snug text-[#29251f] sm:text-sm">
                {feature.title}
              </h3>

              {feature.subtitle && (
                <p className="mt-0.5 text-[11px] leading-tight text-[#29251f] sm:text-xs">
                  {feature.subtitle}
                </p>
              )}
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
