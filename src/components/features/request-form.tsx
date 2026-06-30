"use client";

import { useState } from "react";
import { useFormState as useActionState, useFormStatus } from "react-dom";
import { createRequest } from "@/server/actions/request";
import type { ActionState } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type ReqType = "CORRECTION" | "PAID_LEAVE" | "OVERTIME";
const initial: ActionState = { ok: false };

function Err({ msg }: { msg?: string[] }) {
  return msg ? <p className="text-xs text-destructive">{msg[0]}</p> : null;
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "送信中..." : "申請する"}
    </Button>
  );
}

export function RequestForm() {
  const [type, setType] = useState<ReqType>("PAID_LEAVE");
  const [state, formAction] = useActionState(createRequest, initial);
  const fe = state.fieldErrors;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="type" value={type} />

      <div className="space-y-1.5">
        <Label htmlFor="reqType">申請種別</Label>
        <Select id="reqType" value={type} onChange={(e) => setType(e.target.value as ReqType)}>
          <option value="PAID_LEAVE">有給休暇</option>
          <option value="OVERTIME">残業</option>
          <option value="CORRECTION">打刻修正</option>
        </Select>
      </div>

      {type === "PAID_LEAVE" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="from">開始日</Label>
            <Input id="from" name="from" type="date" />
            <Err msg={fe?.from} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="to">終了日</Label>
            <Input id="to" name="to" type="date" />
            <Err msg={fe?.to} />
          </div>
        </div>
      )}

      {type === "OVERTIME" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="date">対象日</Label>
            <Input id="date" name="date" type="date" />
            <Err msg={fe?.date} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="minutes">残業時間（分）</Label>
            <Input id="minutes" name="minutes" type="number" min={1} max={720} placeholder="90" />
            <Err msg={fe?.minutes} />
          </div>
        </div>
      )}

      {type === "CORRECTION" && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="date">対象日</Label>
            <Input id="date" name="date" type="date" />
            <Err msg={fe?.date} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="clockIn">出勤（修正後）</Label>
              <Input id="clockIn" name="clockIn" type="time" />
              <Err msg={fe?.clockIn} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clockOut">退勤（修正後）</Label>
              <Input id="clockOut" name="clockOut" type="time" />
              <Err msg={fe?.clockOut} />
            </div>
          </div>
        </>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="reason">理由</Label>
        <Textarea id="reason" name="reason" placeholder="申請理由を入力してください" />
        <Err msg={fe?.reason} />
      </div>

      {state.message && (
        <p
          className={`rounded-md px-3 py-2 text-sm ${
            state.ok ? "bg-clock-in/10 text-clock-in" : "bg-destructive/10 text-destructive"
          }`}
        >
          {state.message}
        </p>
      )}

      <Submit />
    </form>
  );
}
