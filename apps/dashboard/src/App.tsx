import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { fetchReviews } from "./api";
import type { Review, ReviewStatus } from "./types";
import { ModeToggle } from "@/components/mode-toggle";
import { LanguageToggle } from "@/components/language-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PAGE_SIZE = 20;

// Radix Select no acepta value="" en un SelectItem, así que usamos un
// sentinel para "todos" y lo traducimos a "sin filtro" al llamar a la API.
const ALL_STATUSES = "all";

const STATUS_BADGE_CLASS: Record<ReviewStatus, string> = {
  pending: "",
  completed: "border-transparent bg-emerald-500/15 text-emerald-600 dark:bg-[#063D2C] dark:text-[#39FF88]",
  failed: "",
};

export function App() {
  const { t } = useTranslation();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | typeof ALL_STATUSES>(ALL_STATUSES);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchReviews({
      limit: PAGE_SIZE,
      offset,
      status: statusFilter === ALL_STATUSES ? undefined : statusFilter,
    })
      .then((data) => {
        setReviews(data.rows);
        setTotal(data.total);
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, [offset, statusFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">PR Review Bot</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ModeToggle />
        </div>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value as ReviewStatus | typeof ALL_STATUSES);
            setOffset(0);
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder={t("status.label")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_STATUSES}>{t("status.all")}</SelectItem>
            <SelectItem value="pending">{t("status.pending")}</SelectItem>
            <SelectItem value="completed">{t("status.completed")}</SelectItem>
            <SelectItem value="failed">{t("status.failed")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <p className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t("detail.error")} {error}
        </p>
      )}

      <div className="rounded-xl border dark:shadow-[0_0_40px_rgba(0,208,132,0.12)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("table.repo")}</TableHead>
              <TableHead>{t("table.pr")}</TableHead>
              <TableHead>{t("table.provider")}</TableHead>
              <TableHead>{t("table.status")}</TableHead>
              <TableHead>{t("table.duration")}</TableHead>
              <TableHead>{t("table.tokens")}</TableHead>
              <TableHead>{t("table.date")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full max-w-32" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}

            {!loading && reviews.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  {t("table.empty")}
                </TableCell>
              </TableRow>
            )}

            {!loading &&
              reviews.map((review) => (
                <TableRow
                  key={review.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedReview(review)}
                >
                  <TableCell className="font-medium">
                    {review.owner}/{review.repo}
                  </TableCell>
                  <TableCell className="max-w-md truncate">
                    #{review.prNumber} {review.prTitle ? `— ${review.prTitle}` : ""}
                  </TableCell>
                  <TableCell>
                    {review.provider}{" "}
                    <span className="text-xs text-muted-foreground">({review.model})</span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={review.status === "failed" ? "destructive" : "secondary"}
                      className={STATUS_BADGE_CLASS[review.status]}
                    >
                      {t(`status.${review.status}`)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {review.durationMs != null ? `${(review.durationMs / 1000).toFixed(1)}s` : "—"}
                  </TableCell>
                  <TableCell>
                    {review.inputTokens ?? "—"} / {review.outputTokens ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(review.createdAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      {!loading && total > 0 && (
        <div className="mt-4 flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
          >
            {t("pagination.previous")}
          </Button>
          <span className="text-sm text-muted-foreground">
            {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} {t("pagination.rangeOf")} {total}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={offset + PAGE_SIZE >= total}
            onClick={() => setOffset(offset + PAGE_SIZE)}
          >
            {t("pagination.next")}
          </Button>
        </div>
      )}

      <ReviewDetailDialog review={selectedReview} onOpenChange={(open) => !open && setSelectedReview(null)} />
    </div>
  );
}

function ReviewDetailDialog({
  review,
  onOpenChange,
}: {
  review: Review | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();

  return (
    <Dialog open={review !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-2xl dark:shadow-[0_0_40px_rgba(0,208,132,0.12)]">
        {review && (
          <>
            <DialogHeader>
              <DialogTitle>
                {review.owner}/{review.repo} #{review.prNumber}
              </DialogTitle>
              <DialogDescription>
                {review.prTitle} · {review.provider} ({review.model})
              </DialogDescription>
            </DialogHeader>

            {review.status === "failed" && review.errorMessage && (
              <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                <strong>{t("detail.error")}</strong> {review.errorMessage}
              </p>
            )}

            {review.commentUrl && (
              <a
                href={review.commentUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-primary underline underline-offset-4"
              >
                {t("detail.viewComment")}
              </a>
            )}

            {review.reviewBody && (
              <div className="prose prose-sm dark:prose-invert max-w-none rounded-lg bg-muted p-3">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{review.reviewBody}</ReactMarkdown>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
