import { zodResolver } from "@hookform/resolvers/zod";
import { type ReactNode, useState } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EraseRequest, MessageOption } from "@/lib/settings";
import { strings } from "@/lib/strings";
import { senderSchema } from "./schemas";

const t = strings.settings.erase;

type EraseSectionProps = {
  messages: readonly MessageOption[];
  accounts: readonly { id: string; address: string }[];
  pending: EraseRequest | null;
  onRequest: (request: EraseRequest) => void;
  onCancel: () => void;
  onConfirm: () => void;
};

function describe(r: EraseRequest): string {
  switch (r.scope) {
    case "messages":
      return t.what.message(r.subject);
    case "sender":
      return t.what.sender(r.address);
    case "account":
      return t.what.account(r.address);
    case "all":
      return t.what.all;
  }
}

/** Right to erasure: one message, one sender, one account, or everything. Always confirmed. */
export function EraseSection(p: EraseSectionProps) {
  const [messageId, setMessageId] = useState("");
  const [accountId, setAccountId] = useState("");
  const sender = useForm({ resolver: zodResolver(senderSchema), defaultValues: { address: "" } });
  const message = p.messages.find((m) => m.id === messageId);
  const account = p.accounts.find((a) => a.id === accountId);
  const senderError = sender.formState.errors.address?.message;
  return (
    <div className="grid gap-4">
      <Row label={t.message}>
        <Select value={messageId} onValueChange={setMessageId}>
          <SelectTrigger aria-label={t.message} className="h-11 w-64">
            <SelectValue placeholder={t.messagePick} />
          </SelectTrigger>
          <SelectContent>
            {p.messages.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.subject}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <EraseButton
          disabled={!message}
          onClick={() =>
            message && p.onRequest({ scope: "messages", id: message.id, subject: message.subject })
          }
        />
      </Row>
      <form
        noValidate
        onSubmit={sender.handleSubmit(({ address }) => {
          p.onRequest({ scope: "sender", address });
          sender.reset();
        })}
      >
        <FormField id="erase-sender" label={t.sender} error={senderError}>
          <div className="flex flex-wrap gap-2">
            <Input
              id="erase-sender"
              type="email"
              autoComplete="off"
              placeholder={t.senderLabel}
              className="h-11 w-64"
              aria-invalid={senderError ? true : undefined}
              {...sender.register("address")}
            />
            <Button type="submit" variant="outline" className="h-11 text-destructive">
              {t.erase}
            </Button>
          </div>
        </FormField>
      </form>
      <Row label={t.account}>
        <Select value={accountId} onValueChange={setAccountId} disabled={p.accounts.length === 0}>
          <SelectTrigger aria-label={t.account} className="h-11 w-64">
            <SelectValue placeholder={p.accounts.length === 0 ? t.noAccounts : t.accountPick} />
          </SelectTrigger>
          <SelectContent>
            {p.accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.address}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <EraseButton
          disabled={!account}
          onClick={() =>
            account && p.onRequest({ scope: "account", id: account.id, address: account.address })
          }
        />
      </Row>
      <Row label={t.all} hint={t.allHint}>
        <EraseButton onClick={() => p.onRequest({ scope: "all" })} />
      </Row>
      <Dialog open={p.pending !== null} onOpenChange={(open) => !open && p.onCancel()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.confirmTitle}</DialogTitle>
            <DialogDescription>
              {p.pending ? describe(p.pending) : null} {t.hint}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={p.onCancel}>
              {strings.settings.cancel}
            </Button>
            <Button variant="destructive" onClick={p.onConfirm}>
              {t.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row(props: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <span className="font-medium text-sm">{props.label}</span>
      {props.hint ? <p className="text-muted-foreground text-xs">{props.hint}</p> : null}
      <div className="flex flex-wrap gap-2">{props.children}</div>
    </div>
  );
}

function EraseButton(props: { disabled?: boolean; onClick: () => void }) {
  return (
    <Button
      variant="outline"
      className="h-11 text-destructive"
      disabled={props.disabled}
      onClick={props.onClick}
    >
      {t.erase}
    </Button>
  );
}
