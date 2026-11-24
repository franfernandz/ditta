import { MessageCircle } from "lucide-react";

export function WhatsAppButton({
  phone,
  storeName,
}: {
  phone: string;
  storeName: string;
}) {
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return null;

  const message = encodeURIComponent(`Hola ${storeName}, te escribo desde Ditta.`);

  return (
    <a
      href={`https://wa.me/${digits}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
      aria-label={`Escribir a ${storeName} por WhatsApp`}
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
