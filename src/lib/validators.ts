import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre"),
  email: z.string().trim().toLowerCase().email("Correo no válido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
});

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Escribe el nombre"),
  idNumber: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{5,20}$/, "Cédula no válida (5 a 20 letras, números o guiones)"),
  phone: z.string().trim().min(5, "Teléfono no válido"),
  email: z.string().trim().toLowerCase().email("Correo no válido").or(z.literal("")),
  notes: z.string().trim().optional(),
});

export const vehicleSchema = z.object({
  customerId: z.string().min(1, "Selecciona un cliente"),
  plate: z.string().trim().toUpperCase().min(3, "Placa no válida"),
  brand: z.string().trim().min(1, "Escribe la marca"),
  model: z.string().trim().min(1, "Escribe el modelo"),
  year: z.coerce.number().int().min(1950, "Año no válido").max(new Date().getFullYear() + 1, "Año no válido"),
  color: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export type FormState = { error?: string; fieldErrors?: Record<string, string[] | undefined> } | undefined;

export const orderSchema = z.object({
  vehicleId: z.string().min(1, "Selecciona un vehículo"),
  complaint: z.string().trim().min(3, "Describe el problema"),
  mileage: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(0, "Kilometraje no válido").optional()),
  mechanicId: z.string().optional(),
});

export const itemSchema = z.object({
  description: z.string().trim().min(2, "Describe el servicio o pieza"),
  quantity: z.coerce.number().int().min(1, "Mínimo 1").max(999),
  unitPrice: z.coerce.number().min(0, "Precio no válido").max(10_000_000),
});

export const partSchema = z.object({
  code: z.string().trim().toUpperCase().min(1, "Escribe el código").max(40),
  name: z.string().trim().min(2, "Escribe el nombre"),
  cost: z.coerce.number().min(0, "Costo no válido").max(10_000_000),
  price: z.coerce.number().min(0, "Precio no válido").max(10_000_000),
  stock: z.coerce.number().int("Debe ser entero").min(0, "No puede ser negativo").max(1_000_000),
  minStock: z.coerce.number().int("Debe ser entero").min(0, "No puede ser negativo").max(1_000_000),
});

export const stockEntrySchema = z.object({
  quantity: z.coerce.number().int("Debe ser entero").min(1, "Mínimo 1").max(1_000_000),
});

export const paymentSchema = z.object({
  amount: z.coerce.number().gt(0, "El monto debe ser mayor que 0").max(10_000_000, "Monto demasiado grande"),
  method: z.enum(["CASH", "CARD", "TRANSFER", "OTHER"], { message: "Elige el método de pago" }),
  note: z.string().trim().max(200, "Máximo 200 caracteres").optional(),
});

const optionalInt = (min: number, max: number, msg: string) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int(msg).min(min, msg).max(max, msg).optional());

export const reminderSchema = z.object({
  title: z.string().trim().min(2, "Describe el servicio (ej. Cambio de aceite)").max(80, "Máximo 80 caracteres"),
  months: optionalInt(1, 60, "Entre 1 y 60 meses"),
  km: optionalInt(100, 200_000, "Entre 100 y 200 000 km"),
});

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Escribe tu contraseña actual"),
    password: z.string().min(8, "Mínimo 8 caracteres"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Las contraseñas no coinciden" });

export const appointmentSchema = z.object({
  vehicleId: z.string().min(1, "Selecciona un vehículo"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige la fecha"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Elige la hora"),
  durationMin: z.coerce.number().int().min(15, "Mínimo 15 minutos").max(480, "Máximo 8 horas"),
  reason: z.string().trim().min(3, "Describe el motivo de la cita").max(200, "Máximo 200 caracteres"),
  notes: z.string().trim().max(500, "Máximo 500 caracteres").optional(),
});

export const serviceSchema = z.object({
  name: z.string().trim().min(2, "Escribe el nombre del servicio").max(80, "Máximo 80 caracteres"),
  price: z.coerce.number().min(0, "Precio no válido").max(10_000_000, "Precio demasiado grande"),
});
