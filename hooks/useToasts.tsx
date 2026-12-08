// ShadCn
import { ToastAction } from "@/components/ui/toast";
import { toast } from "@/components/ui/use-toast";

const useToasts = () => {
    type SendErrorType = {
        email: string;
        sendPdfToMail: (email: string) => void;
    };

    /*
     * One address book per side of the invoice, so the toast has to say which
     * one it means — "Client saved" after saving your own company reads as a
     * bug report.
     */
    const partyNoun = (kind: "sender" | "receiver") =>
        kind === "sender" ? "Pengirim" : "Klien";

    const partySaved = (kind: "sender" | "receiver", name: string) => {
        toast({
            variant: "default",
            title: `${partyNoun(kind)} disimpan`,
            description: `${name} sekarang ada dalam buku alamat Anda.`,
        });
    };

    const partyRemoved = (kind: "sender" | "receiver", name: string) => {
        toast({
            variant: "default",
            title: `${partyNoun(kind)} dihapus`,
            description: `${name} tidak lagi ada dalam buku alamat Anda.`,
        });
    };

    const newInvoiceSuccess = () => {
        toast({
            variant: "default",
            title: "Faktur baru dibuat",
            description: "Berhasil membuat faktur baru",
        });
    };

    const pdfGenerationSuccess = () => {
        toast({
            variant: "default",
            title: "Faktur Anda telah dibuat!",
            description:
                "Anda dapat menampilkan pratinjau, mengunduh, atau menyimpannya dari tab tindakan",
        });
    };

    const saveInvoiceSuccess = () => {
        toast({
            variant: "default",
            title: "Faktur disimpan",
            description: "Detail faktur Anda sekarang disimpan",
        });
    };

    const modifiedInvoiceSuccess = () => {
        toast({
            variant: "default",
            title: "Faktur dimodifikasi",
            description: "Berhasil memodifikasi faktur Anda",
        });
    };

    const sendPdfSuccess = () => {
        toast({
            variant: "default",
            title: "Email terkirim",
            description: "Faktur Anda telah dikirim ke email yang ditentukan",
        });
    };

    const sendPdfError = ({ email, sendPdfToMail }: SendErrorType) => {
        toast({
            variant: "destructive",
            title: "Gagal mengirim email",
            description: "Terjadi kesalahan. Coba lagi dalam beberapa saat",
            action: (
                <ToastAction
                    onClick={() => sendPdfToMail(email)}
                    altText="Coba lagi"
                >
                    Coba lagi
                </ToastAction>
            ),
        });
    };

    /**
     * Surfaced when RHF rejects a submit. Without this the failure was silent
     * apart from a console.log, and on mobile the invalid field is usually on
     * a wizard step that is not currently visible.
     */
    const exportInvoiceError = () => {
        toast({
            variant: "destructive",
            title: "Gagal mengekspor faktur",
            description: "Terjadi kesalahan. Coba lagi dalam beberapa saat.",
        });
    };

    const pdfGenerationError = () => {
        toast({
            variant: "destructive",
            title: "Gagal membuat PDF",
            description: "Terjadi kesalahan. Coba lagi dalam beberapa saat.",
        });
    };

    const formValidationError = () => {
        toast({
            variant: "destructive",
            title: "Periksa kembali formulir",
            description:
                "Beberapa kolom wajib diisi atau tidak valid. Langkah yang masih bermasalah ditandai di bilah progres.",
        });
    };

    const importInvoiceError = () => {
        toast({
            variant: "destructive",
            title: "Error",
            description:
                "Terjadi kesalahan saat mengimpor faktur. Pastikan berkas merupakan ekspor JSON NotaKita yang valid",
        });
    };

    return {
        partySaved,
        partyRemoved,
        newInvoiceSuccess,
        pdfGenerationSuccess,
        saveInvoiceSuccess,
        modifiedInvoiceSuccess,
        sendPdfSuccess,
        sendPdfError,
        pdfGenerationError,
        exportInvoiceError,
        formValidationError,
        importInvoiceError,
    };
};

export default useToasts;
