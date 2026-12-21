import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";

/** Moderation state of customer content. New reviews and questions wait for the operator. */
export type ModerationStatus = "pending" | "published" | "rejected";

/** How an item fits (apparel and shoes). */
export type FitFeedback = "small" | "true" | "large";

/** A review written in the Shop (the catalogue's own reviews are read-only). */
export interface CustomerReview {
  id: string;
  productId: number;
  customerId: string | null;
  name: string;
  rating: number;
  title: string;
  body: string;
  fit: FitFeedback | null;
  /** Small data-URL thumbnails of the customer's photos. */
  photos: string[];
  /** The reviewer bought the product (from their orders). */
  verifiedPurchase: boolean;
  createdAt: string;
  status: ModerationStatus;
  helpful: number;
  notHelpful: number;
  /** Store reply shown under the review. */
  reply: { text: string; at: string } | null;
}

interface Answer {
  id: string;
  text: string;
  by: "store" | "customer";
  name: string;
  createdAt: string;
}

export interface ProductQuestion {
  id: string;
  productId: number;
  customerId: string | null;
  name: string;
  text: string;
  createdAt: string;
  status: ModerationStatus;
  answers: Answer[];
}

type Vote = "up" | "down";

interface ReviewState {
  reviews: CustomerReview[];
  questions: ProductQuestion[];
  /** This device's helpful votes by review id (one vote per review). */
  votes: Record<string, Vote>;
  replaceAll(data: { reviews: CustomerReview[]; questions: ProductQuestion[] }): void;
  addReview(
    input: Omit<CustomerReview, "id" | "createdAt" | "status" | "helpful" | "notHelpful" | "reply">
  ): CustomerReview;
  moderateReview(id: string, status: ModerationStatus, reply?: string): void;
  vote(reviewId: string, vote: Vote): void;
  askQuestion(
    input: Pick<ProductQuestion, "productId" | "customerId" | "name" | "text">
  ): ProductQuestion;
  answerQuestion(id: string, answer: Pick<Answer, "text" | "by" | "name">): void;
  moderateQuestion(id: string, status: ModerationStatus): void;
}

/** Customer reviews, helpful votes and product questions & answers. */
export const useReviewStore = createPersistedStore<ReviewState>(
  {
    name: "reviews",
    partialize: ({ reviews, questions, votes }) => ({ reviews, questions, votes }),
  },
  (set, get) => ({
    reviews: [],
    questions: [],
    votes: {},
    replaceAll: ({ reviews, questions }) => set({ reviews, questions }),
    addReview: (input) => {
      const review: CustomerReview = {
        ...input,
        id: createId("rev"),
        createdAt: new Date().toISOString(),
        status: "pending",
        helpful: 0,
        notHelpful: 0,
        reply: null,
      };
      set((state) => ({ reviews: [review, ...state.reviews] }));
      return review;
    },
    moderateReview: (id, status, reply) =>
      set((state) => ({
        reviews: state.reviews.map((review) =>
          review.id === id
            ? {
                ...review,
                status,
                reply: reply ? { text: reply, at: new Date().toISOString() } : review.reply,
              }
            : review
        ),
      })),
    vote: (reviewId, vote) => {
      const previous = get().votes[reviewId];
      if (previous === vote) return;
      set((state) => ({
        votes: { ...state.votes, [reviewId]: vote },
        reviews: state.reviews.map((review) =>
          review.id === reviewId
            ? {
                ...review,
                helpful: review.helpful + (vote === "up" ? 1 : 0) - (previous === "up" ? 1 : 0),
                notHelpful:
                  review.notHelpful + (vote === "down" ? 1 : 0) - (previous === "down" ? 1 : 0),
              }
            : review
        ),
      }));
    },
    askQuestion: (input) => {
      const question: ProductQuestion = {
        ...input,
        id: createId("qna"),
        createdAt: new Date().toISOString(),
        status: "pending",
        answers: [],
      };
      set((state) => ({ questions: [question, ...state.questions] }));
      return question;
    },
    answerQuestion: (id, answer) =>
      set((state) => ({
        questions: state.questions.map((question) =>
          question.id === id
            ? {
                ...question,
                status: answer.by === "store" ? "published" : question.status,
                answers: [
                  ...question.answers,
                  { ...answer, id: createId("ans"), createdAt: new Date().toISOString() },
                ],
              }
            : question
        ),
      })),
    moderateQuestion: (id, status) =>
      set((state) => ({
        questions: state.questions.map((question) =>
          question.id === id ? { ...question, status } : question
        ),
      })),
  })
);

/** Published customer reviews of a product, newest first. */
export const publishedReviews = (reviews: readonly CustomerReview[], productId: number) =>
  reviews.filter((review) => review.productId === productId && review.status === "published");

/** Average of catalogue and customer ratings (one decimal) and the combined count. */
export function combinedRating(
  product: { rating: number; reviewCount: number },
  reviews: readonly Pick<CustomerReview, "rating">[]
): { rating: number; count: number } {
  const count = product.reviewCount + reviews.length;
  if (!count) return { rating: 0, count: 0 };
  const total =
    product.rating * product.reviewCount + reviews.reduce((sum, review) => sum + review.rating, 0);
  return { rating: Math.round((total / count) * 10) / 10, count };
}
