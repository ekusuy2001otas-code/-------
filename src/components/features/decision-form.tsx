"use client";

import { useFormState as useActionState, useFormStatus } from "react-dom";
import { decideRequest } from "@/server/actions/admin";
import type { ActionState } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const initial: ActionState = { ok: false };

function Buttons() {
  const { pending } = useFormStatus();
  return (
    <div className="flex gap-2">
      <Button
        type="submit"
        name="decision"
        value="APPROVE"
        size="sm"
        disabled={pending}
        className="bg-clock-in text-white hover:bg-clock-in/90"
      >
        承認
      </Button>
      <Button
        type="submit"
        name="decision"
        value="REJECT"
        size="sm"
        variant="destructive"
        disabled={pending}
      >
        却下
      </Button>
    </div>
  );
}

export function DecisionForm({ requestId }: { requestId: string }) {
  const [state, formAction] = useActionState(decideRequest, initial);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="requestId" value={requestId} />
      <Textarea name="comment" rows={2} placeholder="コメント（任意）" className="min-h-0 text-xs" />
      {state.message && (
        <p className={`text-xs ${state.ok ? "text-clock-in" : "text-destructive"}`}>{state.message}</p>
      )}
      <Buttons />
    </form>
  );
}
