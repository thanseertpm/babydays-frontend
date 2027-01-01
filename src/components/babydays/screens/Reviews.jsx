
const reviews = [
  {
    id: 1,
    name: "Priya Sharma",
    avatar: "https://i.pravatar.cc/150?img=47",
    rating: 5,
    review:
      "Comfortable, soft and gentle on my baby's skin. Great comfort and savings.",
  },
  {
    id: 2,
    name: "Rahul K.",
    avatar: "https://i.pravatar.cc/150?img=12",
    rating: 5,
    review:
      "Good quality and comfort! Highly absorbent and perfect for everyday use.",
  },
  {
    id: 3,
    name: "Anjali Menon",
    avatar: "https://i.pravatar.cc/150?img=44",
    rating: 5,
    review:
      "Very soft material and excellent quality. My baby feels comfortable throughout the day.",
  },
  {
    id: 4,
    name: "Arjun Kumar",
    avatar: "https://i.pravatar.cc/150?img=13",
    rating: 5,
    review:
      "Comfortable and excellent absorbency. Great everyday care and protection.",
  },
  {
    id: 5,
    name: "Sneha Nair",
    avatar: "https://i.pravatar.cc/150?img=45",
    rating: 5,
    review:
      "Really happy with the quality. Soft texture and perfect fit for my little one.",
  },
  {
    id: 6,
    name: "Vishnu Raj",
    avatar: "https://i.pravatar.cc/150?img=11",
    rating: 4,
    review:
      "Good product at a reasonable price. The quality and comfort are impressive.",
  },
  {
    id: 7,
    name: "Meera Thomas",
    avatar: "https://i.pravatar.cc/150?img=48",
    rating: 5,
    review:
      "Excellent product! Gentle on sensitive skin and very convenient for everyday use.",
  },
  {
    id: 8,
    name: "Adithya S.",
    avatar: "https://i.pravatar.cc/150?img=14",
    rating: 5,
    review:
      "Loved the quality and absorbency. Definitely a great choice for baby care.",
  },
  {
    id: 9,
    name: "Anita D.",
    avatar: "https://i.pravatar.cc/150?img=49",
    rating: 5,
    review:
      "Comfortable and easy to use. Excellent comfort and lasting protection.",
  },
  {
    id: 10,
    name: "Nikhil Varma",
    avatar: "https://i.pravatar.cc/150?img=15",
    rating: 5,
    review:
      "Amazing quality and value for money. Very satisfied with the overall experience.",
  },
];

export default function Reviews() {
  const duplicatedReviews = [...reviews, ...reviews];

  return (
    <section className="w-full overflow-hidden bg-[#faf9f2] px-0 py-8 sm:py-10">
      <div className="mx-auto mb-7 max-w-6xl px-4">
        <h2 className="text-center text-xl font-bold text-[#29251f] sm:text-2xl">
          Customer Feedback
        </h2>
      </div>

      {/* Automatic review carousel */}
      <div className="review-marquee w-full overflow-hidden  px-4">
        <div className="review-track flex w-max gap-4 px-2">

          {duplicatedReviews.map((review, index) => (
            <article
              key={`${review.id}-${index}`}
              aria-hidden={index >= reviews.length}
              className="
                flex w-[260px] shrink-0 flex-col
                rounded-2xl border border-[#eeece3]
                bg-white/70 p-4
                shadow-[0_3px_12px_rgba(50,40,20,0.06)]
                transition duration-300
                hover:-translate-y-1 hover:shadow-md
                sm:w-[280px]
              "
            >
              {/* Customer details */}
              <div className="mb-3 flex items-center gap-2.5">
                <img
                  src={review.avatar}
                  alt={review.name}
                  className="
                    h-10 w-10 shrink-0 rounded-full
                    border border-[#eee8dc] object-cover
                  "
                  loading="lazy"
                />

                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-[#29251f]">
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

      <style>{`
        .review-marquee {
          padding: 8px 0 16px;
        }

        .review-track {
          animation: review-scroll 45s linear infinite;
          will-change: transform;
        }

        .review-marquee:hover .review-track {
          animation-play-state: paused;
        }

        @keyframes review-scroll {
          from {
            transform: translateX(0);
          }

          to {
            transform: translateX(-50%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .review-track {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}
