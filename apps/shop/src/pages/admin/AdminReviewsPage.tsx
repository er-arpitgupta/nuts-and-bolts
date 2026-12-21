import { MessageSquareText } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { Badge, EmptyState, PageHeader, SegmentedControl, Tabs } from "@nb/ui";
import { useCatalog } from "@/entities/product";
import { useReviewStore, type ModerationStatus } from "@/entities/review";
import { QuestionModerationCard, ReviewModerationCard } from "./ui/ModerationCards";

const KINDS = ["reviews", "questions"] as const;
const STATUSES = [
  "pending",
  "published",
  "rejected",
] as const satisfies readonly ModerationStatus[];
const schema = {
  tab: param.enum(KINDS, "reviews"),
  status: param.enum(STATUSES, "pending"),
};

/** Moderation of customer reviews and product questions. */
export default function AdminReviewsPage() {
  const { t } = useI18n();
  const [{ tab, status }, setQuery] = useUrlState(schema);
  const reviews = useReviewStore((state) => state.reviews);
  const questions = useReviewStore((state) => state.questions);
  const { byId } = useCatalog();
  usePageMeta({ title: t("admin.reviews.title"), noIndex: true });

  const pendingReviews = reviews.filter((review) => review.status === "pending").length;
  const pendingQuestions = questions.filter((question) => question.status === "pending").length;
  const shownReviews = reviews
    .filter((review) => review.status === status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const shownQuestions = questions
    .filter((question) => question.status === status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const count = (kind: (typeof KINDS)[number], value: ModerationStatus) =>
    (kind === "reviews" ? reviews : questions).filter((item) => item.status === value).length;

  const list =
    tab === "reviews" ? (
      shownReviews.length ? (
        <ul className="flex flex-col gap-4">
          {shownReviews.map((review) => (
            <ReviewModerationCard
              key={review.id}
              review={review}
              product={byId.get(review.productId)}
            />
          ))}
        </ul>
      ) : null
    ) : shownQuestions.length ? (
      <ul className="flex flex-col gap-4">
        {shownQuestions.map((question) => (
          <QuestionModerationCard
            key={question.id}
            question={question}
            product={byId.get(question.productId)}
          />
        ))}
      </ul>
    ) : null;

  return (
    <>
      <PageHeader title={t("admin.reviews.title")} description={t("admin.reviews.description")} />
      <Tabs
        label={t("admin.reviews.tabsLabel")}
        value={tab}
        onValueChange={(value) => setQuery({ tab: value })}
        className="mb-5"
        tabs={[
          {
            value: "reviews",
            label: t("admin.reviews.tab.reviews"),
            badge: pendingReviews ? <Badge tone="warning">{pendingReviews}</Badge> : undefined,
          },
          {
            value: "questions",
            label: t("admin.reviews.tab.questions"),
            badge: pendingQuestions ? <Badge tone="warning">{pendingQuestions}</Badge> : undefined,
          },
        ]}
      />
      <SegmentedControl
        label={t("admin.reviews.statusLabel")}
        value={status}
        onValueChange={(value) => setQuery({ status: value })}
        className="mb-5"
        options={STATUSES.map((value) => ({
          value,
          label: t("admin.reviews.statusCount", {
            status: t(`admin.reviews.status.${value}`),
            count: count(tab, value),
          }),
        }))}
      />
      {list ?? (
        <EmptyState
          icon={<MessageSquareText />}
          title={t("admin.reviews.empty.title")}
          description={t(`admin.reviews.empty.${status}`)}
        />
      )}
    </>
  );
}
