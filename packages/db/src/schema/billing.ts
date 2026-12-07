import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { households, users } from "./household.js";

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "trialing",
  "active",
  "past_due",
  "canceled",
]);

/** Hosted billing + module entitlements — one row per household when on Domi Ops cloud */
export const householdSubscriptions = pgTable(
  "household_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    /** JSON array of module keys — ceiling for household Settings toggles on hosted */
    modulesEntitled: text("modules_entitled").notNull(),
    stripeCustomerId: varchar("stripe_customer_id", { length: 256 }),
    stripeSubscriptionId: varchar("stripe_subscription_id", { length: 256 }),
    status: subscriptionStatusEnum("status").notNull().default("trialing"),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    pastDueSince: timestamp("past_due_since", { withTimezone: true }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    scheduledCancelAt: timestamp("scheduled_cancel_at", { withTimezone: true }),
    readOnlySince: timestamp("read_only_since", { withTimezone: true }),
    provider: text("provider").notNull().default("stripe"),
    sourceUpdatedAt: timestamp("source_updated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("household_subscriptions_household_id").on(t.householdId),
    uniqueIndex("household_subscriptions_customer_unique").on(t.stripeCustomerId),
    uniqueIndex("household_subscriptions_subscription_unique").on(t.stripeSubscriptionId),
  ],
);

/** Stripe event idempotency — prevents double-processing on webhook retries */
export const stripeEvents = pgTable("stripe_events", {
  id: varchar("id", { length: 256 }).primaryKey(),
  type: varchar("type", { length: 128 }).notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Durable request identity, committed before calling Stripe. No card data is stored. */
export const billingCheckoutIntents = pgTable("billing_checkout_intents", {
  principalKey: text("principal_key").primaryKey(),
  id: uuid("id").notNull().defaultRandom(),
  plan: text("plan").notNull(),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSessionId: text("stripe_session_id"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Only a digest is stored; an operator issues the bearer code to an approved email. */
export const billingBetaAdmissions = pgTable("billing_beta_admissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  codeHash: varchar("code_hash", { length: 64 }).notNull().unique(),
  approvedEmailHash: varchar("approved_email_hash", { length: 64 }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  reservedPrincipalKey: text("reserved_principal_key"),
  checkoutIntentId: uuid("checkout_intent_id").unique(),
  householdId: uuid("household_id").references(() => households.id, { onDelete: "cascade" }).unique(),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
  redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
  trialStartedAt: timestamp("trial_started_at", { withTimezone: true }),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  feedbackCompletedAt: timestamp("feedback_completed_at", { withTimezone: true }),
  convertedAt: timestamp("converted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Owner confirmation and provider request identity survive checkout retries. */
export const billingKeepIntents = pgTable("billing_keep_intents", {
  id: uuid("id").primaryKey().defaultRandom(),
  householdId: uuid("household_id").notNull().references(() => households.id, { onDelete: "cascade" }),
  ownerUserId: uuid("owner_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  priorSubscriptionId: text("prior_subscription_id").notNull(),
  plan: text("plan").notNull(),
  priceId: text("price_id").notNull(),
  amount: integer("amount").notNull(),
  currency: text("currency").notNull().default("usd"),
  firstChargeAt: timestamp("first_charge_at", { withTimezone: true }).notNull(),
  mode: text("mode").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  stripeSessionId: text("stripe_session_id").unique(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  needsReview: boolean("needs_review").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const billingLifecycleNotices = pgTable("billing_lifecycle_notices", {
  id: uuid("id").primaryKey().defaultRandom(),
  householdId: uuid("household_id").notNull().references(() => households.id, { onDelete: "cascade" }),
  ownerUserId: uuid("owner_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  subscriptionId: text("subscription_id").notNull(),
  kind: text("kind").notNull(),
  anchorAt: timestamp("anchor_at", { withTimezone: true }).notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("billing_lifecycle_notice_delivery").on(t.householdId, t.ownerUserId, t.subscriptionId, t.kind, t.anchorAt)]);
