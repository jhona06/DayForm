import { Suspense } from "react";
import { HabitsModule } from "@/modules/habits/habits";
export default function Page() { return <Suspense><HabitsModule /></Suspense>; }
