
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Star,
  MessageSquare,
  Send,
  Clock3,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";

type Feedback = {
  id: string;
  category: string;
  rating: number;
  subject: string | null;
  message: string;
  createdAt: string;
};

const categories = [
  "Website Experience",
  "Booking & Payments",
  "Facilities",
  "Cleanliness & Maintenance",
  "Crowd Management",
  "Other",
];

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10";

const cardClass =
  "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export default function FeedbackPage() {
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState(categories[0]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadFeedback() {
      try {
        const response = await fetch("/api/visitor/feedback");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load feedback.");
        }

        setFeedbacks(data.feedbacks || []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadFeedback();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (rating < 1 || rating > 5) {
      setError("Please select a star rating.");
      return;
    }

    if (message.trim().length < 10) {
      setError("Please write at least 10 characters of feedback.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/visitor/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rating,
          category,
          subject,
          message,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to submit feedback.");
      }

      setFeedbacks((previous) => [
        data.feedback,
        ...previous,
      ]);

      setRating(0);
      setCategory(categories[0]);
      setSubject("");
      setMessage("");
      setSuccess("Thank you! Your feedback has been submitted.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-10">
      {/* Page heading */}
      <div>
        <p className="text-sm font-medium text-purple-600 dark:text-purple-400">
          YOUR VOICE MATTERS
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
          Feedback & Suggestions
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Help us make HeritageFlow better. Share your experience,
          report an issue, or suggest something you'd love to see.
        </p>
      </div>

      {/* Introduction card */}
      <section className="relative overflow-hidden rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50 via-white to-purple-100 p-6 dark:border-purple-500/20 dark:from-purple-500/10 dark:via-card dark:to-purple-500/5 sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
            <Sparkles size={23} />
          </div>

          <h2 className="text-xl font-bold text-foreground sm:text-2xl">
            Help us preserve a better experience
          </h2>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Your suggestions help us improve the way visitors
            discover, explore, and experience India's heritage.
          </p>
        </div>

        <MessageSquare
          size={125}
          className="absolute -bottom-7 -right-5 rotate-12 text-purple-200/60 dark:text-purple-400/10"
        />
      </section>

      {/* Feedback form */}
      <section className={cardClass}>
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-purple-100 p-3 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
            <MessageSquare size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-foreground">
              Share your feedback
            </h2>
            <p className="text-sm text-muted-foreground">
              Tell us about your experience with HeritageFlow.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Rating */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-foreground">
              How would you rate your experience?
            </label>

            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value} out of 5 stars`}
                  aria-pressed={rating === value}
                  className="rounded-lg p-1 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <Star
                    size={32}
                    className={
                      value <= rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/40"
                    }
                  />
                </button>
              ))}

              <span className="ml-2 text-sm text-muted-foreground">
                {rating === 0
                  ? "Select a rating"
                  : `${rating} out of 5`}
              </span>
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <label
              htmlFor="feedback-category"
              className="block text-sm font-medium text-foreground"
            >
              Feedback category
            </label>

            <select
              id="feedback-category"
              className={inputClass}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <label
              htmlFor="feedback-subject"
              className="block text-sm font-medium text-foreground"
            >
              Subject
              <span className="ml-2 font-normal text-muted-foreground">
                (Optional)
              </span>
            </label>

            <input
              id="feedback-subject"
              className={inputClass}
              placeholder="Give your feedback a short title"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              maxLength={100}
            />

            <p className="text-right text-xs text-muted-foreground">
              {subject.length}/100
            </p>
          </div>

          {/* Message */}
          <div className="space-y-2">
            <label
              htmlFor="feedback-message"
              className="block text-sm font-medium text-foreground"
            >
              Your feedback
            </label>

            <textarea
              id="feedback-message"
              className={`${inputClass} min-h-36 resize-y`}
              placeholder="Share your experience, suggestions, or any issues you encountered..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={3000}
              required
            />

            <p className="text-right text-xs text-muted-foreground">
              {message.length}/3000
            </p>
          </div>

          {/* Error and success messages */}
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-500/20 dark:bg-green-500/10 dark:text-green-300">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              {success}
            </div>
          )}

          {/* Submit */}
          <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Your feedback will be associated with your visitor account.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={17} />
                  Submit feedback
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Feedback history */}
      <section className={cardClass}>
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-purple-100 p-3 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
            <Clock3 size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-foreground">
              Your previous feedback
            </h2>
            <p className="text-sm text-muted-foreground">
              A record of the feedback you've shared with us.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 size={18} className="animate-spin" />
            Loading your feedback...
          </div>
        ) : feedbacks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-5 py-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
              <MessageSquare size={22} />
            </div>

            <h3 className="font-semibold text-foreground">
              No feedback yet
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              Your submitted feedback will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedbacks.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-border bg-background p-4 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <span className="inline-flex rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
                      {item.category}
                    </span>

                    <h3 className="mt-3 font-semibold text-foreground">
                      {item.subject || "Feedback"}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <Star
                        key={value}
                        size={15}
                        className={
                          value <= item.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-muted-foreground/30"
                        }
                      />
                    ))}
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                  {item.message}
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                  <Clock3 size={14} />
                  Submitted on {formatDate(item.createdAt)}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
