import { z } from "zod";

// Variables
import { DATE_OPTIONS, SIGNATURE_FONTS } from "@/lib/variables";

/**
 * Roughly 2MB of binary once base64-decoded — generous for a logo, but bounded.
 */
const MAX_LOGO_CHARS = 3_000_000;

/**
 * The logo is rendered as `<img src>` inside the HTML handed to Puppeteer, so
 * an arbitrary URL here means the server fetches it — a straightforward SSRF
 * into cloud metadata endpoints or internal services. The app only ever
 * produces base64 data URLs (see FormFile), so anything else is rejected.
 */
const imageDataUrl = z
    .string()
    .max(MAX_LOGO_CHARS, { message: "Logo terlalu besar" })
    .refine((value) => value === "" || /^data:image\/[a-z0-9.+-]+;base64,/i.test(value), {
        message: "Logo harus berupa gambar yang disematkan",
    });

// TODO: Refactor some of the validators. Ex: name and zipCode or address and country have same rules
// Field Validators — messages in Bahasa Indonesia.
const fieldValidators = {
    name: z
        .string()
        .min(2, { message: "Nama minimal 2 karakter" })
        .max(50, { message: "Nama maksimal 50 karakter" }),
    address: z
        .string()
        .min(2, { message: "Alamat minimal 2 karakter" })
        .max(70, { message: "Alamat maksimal 70 karakter" }),
    zipCode: z
        .string()
        .min(2, { message: "Kode pos minimal 2 karakter" })
        .max(20, { message: "Kode pos maksimal 20 karakter" }),
    city: z
        .string()
        .min(1, { message: "Kota wajib diisi" })
        .max(50, { message: "Kota maksimal 50 karakter" }),
    country: z
        .string()
        .min(1, { message: "Negara wajib diisi" })
        .max(70, { message: "Negara maksimal 70 karakter" }),
    email: z
        .string()
        .email({ message: "Format email tidak valid" })
        .min(5, { message: "Email minimal 5 karakter" })
        .max(30, { message: "Email maksimal 30 karakter" }),
    phone: z
        .string()
        .min(1, { message: "Telepon wajib diisi" })
        .max(50, { message: "Telepon maksimal 50 karakter" }),

    /*
     * Dates.
     *
     * On the client react-hook-form holds real Date objects, but JSON has no
     * date type — over the wire these arrive as ISO strings. A bare `z.date()`
     * therefore passes in the browser and fails on the server, so accept both
     * and normalise. The `.pipe` keeps the existing display-string transform.
     */
    date: z
        .union([z.date(), z.string(), z.number()])
        .pipe(z.coerce.date())
        .transform((date) =>
            new Date(date).toLocaleDateString("en-US", DATE_OPTIONS)
        ),

    // Items
    quantity: z.coerce
        .number()
        .gt(0, { message: "Jumlah harus lebih dari 0" }),
    unitPrice: z.coerce
        .number()
        .gt(0, { message: "Tarif harus lebih dari 0" })
        .lte(Number.MAX_SAFE_INTEGER, { message: `Tarif maksimal ${Number.MAX_SAFE_INTEGER}` }),

    // Strings
    string: z.string(),
    stringMin1: z.string().min(1, { message: "Wajib diisi" }),
    stringToNumber: z.coerce.number(),

    // Charges
    stringToNumberWithMax: z.coerce.number().max(1000000),

    stringOptional: z.string().optional(),

    nonNegativeNumber: z.coerce.number().nonnegative({
        message: "Harus berupa angka",
    }),
};

const CustomInputSchema = z.object({
    key: z.string(),
    value: z.string(),
});

const InvoiceSenderSchema = z.object({
    name: fieldValidators.name,
    address: fieldValidators.address,
    zipCode: fieldValidators.zipCode,
    city: fieldValidators.city,
    country: fieldValidators.country,
    email: fieldValidators.email,
    phone: fieldValidators.phone,
    customInputs: z.array(CustomInputSchema).optional(),
});

const InvoiceReceiverSchema = z.object({
    name: fieldValidators.name,
    address: fieldValidators.address,
    zipCode: fieldValidators.zipCode,
    city: fieldValidators.city,
    country: fieldValidators.country,
    email: fieldValidators.email,
    phone: fieldValidators.phone,
    customInputs: z.array(CustomInputSchema).optional(),
});

const ItemSchema = z.object({
    name: fieldValidators.stringMin1,
    description: fieldValidators.stringOptional,
    quantity: fieldValidators.quantity,
    unitPrice: fieldValidators.unitPrice,
    total: fieldValidators.stringToNumber,
});

/**
 * Bank account number: 5–34 characters, letters, digits, spaces and dashes
 * only. Covers IBANs and local account numbers alike.
 */
const accountNumber = z
    .string()
    .min(5, { message: "Nomor rekening minimal 5 karakter" })
    .max(34, { message: "Nomor rekening maksimal 34 karakter" })
    .regex(/^[A-Za-z0-9\s-]+$/, {
        message: "Nomor rekening hanya boleh berisi huruf, angka, spasi, dan strip",
    });

const PaymentInformationSchema = z.object({
    bankName: fieldValidators.stringMin1,
    accountName: fieldValidators.stringMin1,
    accountNumber,
});

/**
 * Discount and tax are capped at 100% when expressed as a percentage. A fixed
 * amount is unbounded, so the cap only applies while `amountType` is
 * "percentage".
 */
const percentage0to100 = (label: string) =>
    z
        .number()
        .min(0, { message: `${label} minimal 0%` })
        .max(100, { message: `${label} maksimal 100%` });

const DiscountDetailsSchema = z.object({
    amount: fieldValidators.stringToNumberWithMax,
    amountType: fieldValidators.string,
}).refine(
    (data) => {
        if (data.amountType === "percentage") {
            const n = Number(data.amount);
            return !isNaN(n) && n >= 0 && n <= 100;
        }
        return true;
    },
    {
        message: "Diskon harus antara 0% dan 100%",
        path: ["amount"],
    }
);

const TaxDetailsSchema = z.object({
    amount: fieldValidators.stringToNumberWithMax,
    taxID: fieldValidators.string,
    amountType: fieldValidators.string,
}).refine(
    (data) => {
        if (data.amountType === "percentage") {
            const n = Number(data.amount);
            return !isNaN(n) && n >= 0 && n <= 100;
        }
        return true;
    },
    {
        message: "Pajak harus antara 0% dan 100%",
        path: ["amount"],
    }
);

const ShippingDetailsSchema = z.object({
    cost: fieldValidators.stringToNumberWithMax,
    costType: fieldValidators.string,
});

const SignatureSchema = z.object({
    data: fieldValidators.string,
    // Interpolated into a Google Fonts URL during PDF generation, so it is
    // restricted to the fonts the UI actually offers.
    fontFamily: z
        .enum(SIGNATURE_FONTS.map((font) => font.name) as [string, ...string[]])
        .optional(),
});

/**
 * Presentation options. Every field optional with a default so existing saved
 * invoices keep validating.
 */
const ThemeSchema = z.object({
    // Restricted to a hex literal: the value is interpolated into inline
    // styles in the templates, including in the PDF.
    accentColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/, { message: "Warna harus berupa kode heksadesimal" })
        .optional(),
    fontId: z
        .enum(["outfit", "plexSans", "sourceSerif", "plexMono"])
        .optional(),
    // "spacious" is new; the two older values still validate, so invoices
    // saved before it existed keep loading.
    density: z.enum(["compact", "comfortable", "spacious"]).optional(),
});

/**
 * Parses a date-ish value (Date, ISO string, or the formatted string this
 * schema itself produces) into epoch milliseconds, or null when unparseable.
 */
const toTimestamp = (value: string | Date | number): number | null => {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? null : time;
};

const InvoiceDetailsSchema = z.object({
    theme: ThemeSchema.optional(),
    invoiceLogo: imageDataUrl.optional(),
    invoiceNumber: fieldValidators.stringMin1,
    invoiceDate: fieldValidators.date,
    dueDate: fieldValidators.date,
    purchaseOrderNumber: fieldValidators.stringOptional,
    currency: fieldValidators.string,
    language: fieldValidators.string,
    // At least one line item is required for a usable invoice.
    items: z.array(ItemSchema).min(1, { message: "Minimal tambahkan 1 item" }),
    paymentInformation: PaymentInformationSchema.optional(),
    taxDetails: TaxDetailsSchema.optional(),
    discountDetails: DiscountDetailsSchema.optional(),
    shippingDetails: ShippingDetailsSchema.optional(),
    subTotal: fieldValidators.nonNegativeNumber,
    totalAmount: fieldValidators.nonNegativeNumber,
    totalAmountInWords: fieldValidators.string,
    additionalNotes: fieldValidators.stringOptional,
    paymentTerms: fieldValidators.stringMin1,
    signature: SignatureSchema.optional(),
    updatedAt: fieldValidators.stringOptional,
    pdfTemplate: z.number(),
}).refine(
    (data) => {
        const issued = toTimestamp(data.invoiceDate);
        const due = toTimestamp(data.dueDate);
        // An unparseable date is reported by the field validator above.
        if (issued === null || due === null) return true;
        // Due date must not be before the invoice date.
        return due >= issued;
    },
    {
        message: "Jatuh tempo tidak boleh sebelum tanggal faktur.",
        path: ["dueDate"],
    }
);

const InvoiceSchema = z.object({
    sender: InvoiceSenderSchema,
    receiver: InvoiceReceiverSchema,
    details: InvoiceDetailsSchema,
});

export { InvoiceSchema, ItemSchema };
