-- CreateTable
CREATE TABLE "JobOpening" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobOpening_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobApplication" (
    "id" SERIAL NOT NULL,
    "role" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "dob" DATE NOT NULL,
    "address" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "comments" TEXT,
    "resumeFile" TEXT NOT NULL,
    "resumeName" TEXT NOT NULL,
    "remarks" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobApplication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JobOpening_title_key" ON "JobOpening"("title");

-- Starting openings (editable in /admin/careers)
INSERT INTO "JobOpening" ("title", "description") VALUES
    ('Trainer', 'Teach and mentor students in our training programs, run hands-on sessions and help learners become industry ready.'),
    ('Software Engineer', 'Design, build and maintain the web and mobile products that colleges and students use every day.'),
    ('Product Analyst (Operational Manager)', 'Study how our products are used, turn feedback into clear requirements and keep day-to-day operations running smoothly.'),
    ('Channel Partner', 'Partner with us to take LEARNSQUARE products and training programs to colleges and institutions in your region.'),
    ('Intern', 'Learn on real projects alongside our team while building practical, job-ready skills.');

UPDATE "JobOpening" SET "isFeatured" = true WHERE "title" = 'Product Analyst (Operational Manager)';
