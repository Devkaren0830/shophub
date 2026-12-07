import { z } from "zod";

export const createOrderSchema = z.object({
  items: z.array(
    z.object({
      product_id: z.string().or(z.number()),
      quantity: z.string().or(z.number()),
      shipping_address: z.string().optional(),
    }),
  ),
  shipping_address: z.string().optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]),
  location: z.string().max(255).optional(),
  note: z.string().max(500).optional(),
});

export const addTrackingSchema = z.object({
  location: z.string().trim().min(2).max(255),
  note: z.string().max(500).optional(),
});
