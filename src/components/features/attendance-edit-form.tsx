"use client";

import { useFormState as useActionState, useFormStatus } from "react-dom";
import { editAttendance } from "@/server/actions/admin";
import type { ActionState } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: ActionState = { ok: false };

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "保存中..." : "修正を保存"}
    </Button>
  );
}

export function AttendanceEditForm({
  recordId,
  clockIn,
  clockOut,
  totalBreakTime,
}: {
  recordId: string;
  clockIn: string;
  clockOut: string;
  totalBreakTime: number;
}) {
  const [state, formAction] = useActionState(editAttendance, initial);
  const fe = state.fieldErrors;

  return (
    <form action={formAction} className="grid grid-cols-2 gap-3 rounded-md bg-muted/40 p-3 sm:grid-cols-4">
      <input type="hidden" name="recordId" value={recordId} />
      <div className="space-y-1">
        <Label htmlFor={`in-${recordId}`} className="text-xs">出勤</Label>
        <Input id={`in-${recordId}`} name="clockIn" type="time" defaultValue={clockIn} className="h-9" />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`out-${recordId}`} className="text-xs">退勤</Label>
        <Input id={`out-${recordId}`} name="clockOut" type="time" defaultValue={clockOut} className="h-9" />
        {fe?.clockOut && <p className="text-xs text-destructive">{fe.clockOut[0]}</p>}
      </div>
      <div className="space-y-1">
        <Label htmlFor={`brk-${recordId}`} className="text-xs">休憩(分)</Label>
        <Input id={`brk-${recordId}`} name="totalBreakTime" type="number" min={0} defaultValue={totalBreakTime} className="h-9" />
      </div>
      <div className="col-span-2 space-y-1 sm:col-span-4">
        <Label htmlFor={`rsn-${recordId}`} className="text-xs">修正理由（必須）</Label>
        <Input id={`rsn-${recordId}`} name="reason" placeholder="例：打刻漏れの補正" className="h-9" />
        {fe?.reason && <p className="text-xs text-destructive">{fe.reason[0]}</p>}
      </div>
      <div className="col-span-2 flex items-center gap-3 sm:col-span-4">
        <Submit />
        {state.message && (
          <span className={`text-xs ${state.ok ? "text-clock-in" : "text-destructive"}`}>{state.message}</span>
        )}
      </div>
    </form>
  );
}
