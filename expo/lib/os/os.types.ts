import type { SFSymbol } from "sf-symbols-typescript";

/** A Home Screen quick action (up to four): opens `route`, and runs `action` first when set. */
export type OSQuickAction = {
  id: string;
  title: string;
  subtitle?: string;
  symbol: SFSymbol;
  route: string;
  action?: string;
};

export type OSConfig = {
  quickActions?: OSQuickAction[];
};

export type OSSource = "shortcuts" | "quickAction";

export type OSInvocation =
  | { kind: "action"; id: string; source: OSSource; value?: boolean }
  | { kind: "open"; route: string; source: OSSource };

export type OSActionHandler = (id: string, context: { source: OSSource; value?: boolean }) => void;
