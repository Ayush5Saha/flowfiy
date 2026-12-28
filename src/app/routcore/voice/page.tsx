import type { Metadata } from "next";
import { signedIn } from "@/lib/voice/auth";
import { Desk, SignIn } from "./Desk";
import "./desk.css";

export const metadata: Metadata = { title: "Voice workspace · Routcore", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function VoicePage() {
  return <main className="vd">{(await signedIn()) ? <Desk /> : <SignIn />}</main>;
}
