# IDGM Universal

The website for IDGM Universal Limited: an online shop (farm produce and kitchenware), property listings with enquiries, and an admin area. One Next.js app with one PostgreSQL database. It runs on Vercel and Supabase.

## Run it on your computer

```bash
npm install
npx prisma dev -n idgm --detach   # local database, no Docker. `npx prisma dev ls` shows its address
cp .env.example .env              # then fill in DATABASE_URL and BETTER_AUTH_SECRET
npm run db:deploy
npm run db:seed                   # demo products and test logins, local only
npm run dev                       # http://localhost:3100
```

Emails are printed in the terminal and uploads go to `.uploads` until the real services are connected.

## Who can do what

| Role | Can manage |
| --- | --- |
| Customer | Their own orders and details |
| Staff | Orders, products, categories, property, messages |
| Admin | Everything above, plus payments, refunds, discount codes, people, settings and the activity log |

## Put it online

1. **Supabase**: create a project. Put the transaction pooler address in `DATABASE_URL` and the session pooler address in `DIRECT_URL`.
2. `npm run db:deploy`, then `npm run setup` (categories, contact details, delivery prices, and the rice as a draft).
3. Add the Supabase URL and service role key, then `npm run storage:setup`.
4. **Vercel**: import the repository and add the variables from `.env.example`. Leave `BETTER_AUTH_URL` unset there.
5. **Paystack**: set the webhook to `https://YOUR-DOMAIN/api/paystack/webhook`.
6. **Resend**: verify the domain, then set `RESEND_API_KEY` and `EMAIL_FROM`.
7. Sign up on the site, then `npm run setup -- --admin your@email` to become its first admin.

Never run `db:seed` on the live database. It refuses anyway.

## How the money works

- The browser sends only product ids and quantities. `src/lib/quote.ts` works out every price, discount and delivery fee from the database.
- `src/lib/payments.ts` marks an order paid once, even when Paystack's webhook and the customer's return arrive together. Stock is taken at that moment.
- If something doesn't add up (paid twice, sold out while paying, paid after cancelling), the order is marked "Needs attention" for a person.
- Bank transfers are approved by an admin. Refunds are sent from Paystack or the bank, then recorded on the order.
