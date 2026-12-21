import { useReviewStore } from "./store";

/** Deletes a review (the author's "Delete" in My reviews) together with this device's vote on it. */
export function removeReview(id: string): void {
  useReviewStore.setState((state) => {
    const { [id]: _removed, ...votes } = state.votes;
    return { reviews: state.reviews.filter((review) => review.id !== id), votes };
  });
}
