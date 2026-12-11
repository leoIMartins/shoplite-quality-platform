import { z } from 'zod';

/**
 * Response contracts. Every API test parses the body with one of these, so a
 * renamed field or a type change fails loudly even when the status code is fine.
 * Next step on the roadmap: consumer-driven contracts with Pact.
 */
export const ErrorSchema = z.object({ error: z.string().min(1) }).strict();

export const UserSchema = z.object({ id: z.uuid(), name: z.string(), email: z.email() }).strict(); // .strict() guarantees no password (or anything else) leaks

export const LoginResponseSchema = z
  .object({ token: z.string().regex(/^[a-f0-9]{48}$/), user: UserSchema })
  .strict();

export const ProductSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string().min(1),
    price: z.number().int().positive(), // cents
    stock: z.number().int().nonnegative(),
  })
  .strict();

export const ProductListSchema = z.array(ProductSchema).nonempty();

export const CartItemSchema = z
  .object({
    productId: z.number().int(),
    name: z.string(),
    price: z.number().int(),
    quantity: z.number().int().positive(),
    subtotal: z.number().int(),
  })
  .strict();

export const CartSchema = z
  .object({ items: z.array(CartItemSchema), total: z.number().int().nonnegative() })
  .strict();

export const OrderSchema = z
  .object({
    id: z.string().regex(/^ORD-[A-F0-9]{8}$/),
    items: z.array(CartItemSchema).nonempty(),
    total: z.number().int().positive(),
    status: z.literal('confirmed'),
    createdAt: z.iso.datetime(),
  })
  .strict();

export type User = z.infer<typeof UserSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type Cart = z.infer<typeof CartSchema>;
export type Order = z.infer<typeof OrderSchema>;
