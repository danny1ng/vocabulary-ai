-- Add directional learning statuses while keeping shared SRS schedule fields
ALTER TABLE "Card"
ADD COLUMN "forwardStatus" "CardStatus" NOT NULL DEFAULT 'NEW',
ADD COLUMN "reverseStatus" "CardStatus" NOT NULL DEFAULT 'NEW';
