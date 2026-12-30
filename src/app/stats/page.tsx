import type { Metadata } from "next";
import { StatsView } from "@/components/StatsView";

export const metadata: Metadata = {
  title: "Stats & History · Qwirkle Scorekeeper",
  description:
    "View Qwirkle win streaks, high scores, average scores, Qwirkle counts, and completed game history.",
};

export default function StatsPage() {
  return <StatsView />;
}
