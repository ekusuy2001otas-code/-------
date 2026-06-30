"use client";

import { useTransition } from "react";
import { cancelRequest } from "@/server/actions/request";
import { Button } from "@/components/ui/button";

export function CancelRequestButton({ requestId }: { requestId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await cancelRequest(requestId);
        })
      }
    >
      {pending ? "処理中..." : "取下げ"}
    </Button>
  );
}
