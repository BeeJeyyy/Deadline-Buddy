"use client";

import { useEffect, useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

interface ShareMessageProps {
  initialText: string;
  label?: string;
}

export function ShareMessage({ initialText, label = "Message for your group chat" }: ShareMessageProps) {
  const [text, setText] = useState(initialText);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => setCanShare(typeof navigator.share === "function"), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Message copied. Paste it in your group chat.");
    } catch {
      toast.error("Couldn’t copy. Select the message and copy it yourself.");
    }
  };

  const share = async () => {
    try {
      await navigator.share({ text });
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("Couldn’t open sharing. Use Copy instead.");
    }
  };

  return (
    <div className="space-y-3">
      <label htmlFor="share-message" className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id="share-message"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        className="w-full resize-none rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        {canShare && (
          <Button onClick={share} className="h-11 rounded-xl sm:flex-1">
            <Share2 /> Share
          </Button>
        )}
        <Button onClick={copy} variant={canShare ? "outline" : "default"} className="h-11 rounded-xl sm:flex-1">
          <Copy /> Copy message
        </Button>
      </div>
    </div>
  );
}