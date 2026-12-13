-- Defense in depth (security-reviewer finding #1 on the #2 PR): the database itself rejects
-- impossible money and rate values, even if an application validator is bypassed.
-- Prisma does not model CHECK constraints, so they live only in this migration.
ALTER TABLE "CardProduct" ADD CONSTRAINT "CardProduct_annualFeeCents_nonnegative" CHECK ("annualFeeCents" >= 0);
ALTER TABLE "CardRewardRate" ADD CONSTRAINT "CardRewardRate_rateBasisPoints_nonnegative" CHECK ("rateBasisPoints" >= 0);
ALTER TABLE "BonusTracker" ADD CONSTRAINT "BonusTracker_targetSpendCents_positive" CHECK ("targetSpendCents" > 0);
ALTER TABLE "BonusTracker" ADD CONSTRAINT "BonusTracker_spentCents_nonnegative" CHECK ("spentCents" >= 0);
