import { useState } from "react";
import { Copy, Check, Download } from "lucide-react";
import { Button } from "./ui/button";

type Props = {
  /** The URL (or any text) to encode. */
  value: string;
  /** Shown below the QR as the human-readable link, if different from value. */
  displayLabel?: string;
  size?: number;
};

/**
 * Renders a QR code by requesting one from goqr.me's public API rather
 * than bundling a QR-encoding library — this avoids adding a new
 * dependency for something that's just an image. If that service is ever
 * unreachable the img simply fails to load; nothing else on the page
 * depends on it.
 */
const QrCodeCard = ({ value, displayLabel, size = 220 }: Props) => {
  const [copied, setCopied] = useState(false);
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(
    value
  )}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <img
        src={qrImageUrl}
        alt="QR code"
        width={size}
        height={size}
        className="rounded-md border p-2 bg-white"
      />
      <p className="text-xs text-muted-foreground break-all max-w-xs">
        {displayLabel || value}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 mr-1.5" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy link
            </>
          )}
        </Button>
        <a href={qrImageUrl} download="munchmap-qr.png">
          <Button type="button" variant="outline" size="sm">
            <Download className="h-3.5 w-3.5 mr-1.5" /> Download
          </Button>
        </a>
      </div>
    </div>
  );
};

export default QrCodeCard;
