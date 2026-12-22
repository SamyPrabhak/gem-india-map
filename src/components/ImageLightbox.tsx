import { useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

interface Props {
  src: string | null;
  alt: string;
  onClose: () => void;
}

export function ImageLightbox({ src, alt, onClose }: Props) {
  const returnFocusRef = useRef<HTMLElement | null>(null);

  return (
    <Dialog.Root
      open={src !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {src ? (
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[1200] bg-[color:var(--ink)]/85 backdrop-blur-sm" />
          <Dialog.Content
            className="fixed inset-0 z-[1201] flex items-center justify-center p-4"
            onOpenAutoFocus={() => {
              returnFocusRef.current = document.activeElement as HTMLElement | null;
            }}
            onCloseAutoFocus={(event) => {
              const target = returnFocusRef.current;
              if (target?.isConnected) {
                event.preventDefault();
                target.focus();
              }
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget) onClose();
            }}
          >
            <Dialog.Title className="sr-only">Enlarged image: {alt}</Dialog.Title>
            <Dialog.Description className="sr-only">
              Press Escape or use the close button to return to the page.
            </Dialog.Description>
            <Dialog.Close
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--gold)] text-[color:var(--ink)] shadow transition hover:bg-[color:var(--gold-deep)] hover:text-[color:var(--ivory)]"
              aria-label="Close enlarged image"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Dialog.Close>
            <img
              src={src}
              alt={alt}
              className="max-h-[92vh] max-w-[95vw] rounded-lg object-contain shadow-2xl"
            />
          </Dialog.Content>
        </Dialog.Portal>
      ) : null}
    </Dialog.Root>
  );
}

export default ImageLightbox;
