"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { payAction, type PaymentState } from "./actions";

const initialState: PaymentState = { error: null };

export function PayForm() {
  const [state, formAction, pending] = useActionState(payAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Processing..." : "Pay and unlock CraftDesk"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Demo checkout: no card is charged.
      </p>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
