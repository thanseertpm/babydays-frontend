


const reviews = [
  {
    name: "Priya Sharma",
    avatar: "https://i.pravatar.cc/150?img=47",
    rating: 5,
    review: "Comfortable, soft and gentle on my baby's skin. Great comfort and savings.",
  },
  {
    name: "Rahul K.",
    avatar: "https://i.pravatar.cc/150?img=12",
    rating: 5,
    review: "Good quality and comfort! Highly absorbent and perfect for everyday use.",
  },
  {
    name: "Rahul K.",
    avatar: "https://i.pravatar.cc/150?img=13",
    rating: 5,
    review: "Comfortable and excellent absorbency. Great everyday care and protection.",
  },
  {
    name: "Anita D.",
    avatar: "https://i.pravatar.cc/150?img=44",
    rating: 5,
    review: "Comfortable and easy to use. Excellent comfort and lasting protection.",
  },
];



export default function Reviews() {
  return (
    <section className="w-full bg-[#faf9f2] px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-6xl">

        {/* Section heading */}
        <h2 className="mb-7 text-center text-xl font-bold text-[#29251f] sm:text-2xl">
          Customer Love
        </h2>

        {/* Review cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reviews.map((review, index) => (
            <article
              key={index}
              className="rounded-2xl border border-[#eeece3] bg-white/70 p-4 shadow-[0_3px_12px_rgba(50,40,20,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-md"
            >

              {/* Customer details */}
              <div className="mb-3 flex items-center gap-2.5">
                <img
                  src={review.avatar}
                  alt={review.name}
                  className="h-10 w-10 shrink-0 rounded-full border border-[#eee8dc] object-cover"
                  loading="lazy"
                />

                <div>
                  <h3 className="text-sm font-semibold text-[#29251f]">
                    {review.name}
                  </h3>

                  {/* Star rating */}
                  <div
                    className="flex text-sm leading-none text-[#e6bd45]"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {"★".repeat(review.rating)}
                  </div>
                </div>
              </div>

              {/* Review text */}
              <p className="min-h-[65px] text-xs leading-relaxed text-[#49453e]">
                {review.review}
              </p>



            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
