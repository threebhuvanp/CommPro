import { pool } from "../db/pool";

interface SeedHall {
  name: string;
  location: string;
  capacity: number;
  hallType: string;
  description: string;
  facilities: string[];
  imageUrl: string;
  hourlyRate: number;
}

const DEMO_HALLS: SeedHall[] = [
  {
    name: "Community Main Hall",
    location: "Community Centre, Main Building",
    capacity: 250,
    hallType: "Multipurpose hall",
    description:
      "Main multipurpose community hall suitable for gatherings, celebrations and meetings.",
    facilities: [
      "Air Conditioning",
      "Stage & Podium",
      "PA Sound System",
      "Projector & Screen",
      "250 Chairs & Tables",
      "Wheelchair Accessible",
    ],
    imageUrl: "/images/halls/community-main-hall.jpg",
    hourlyRate: 2500,
  },
  {
    name: "Grand Celebration Hall",
    location: "East Wing, Ground Floor",
    capacity: 500,
    hallType: "Banquet hall",
    description:
      "Expansive banquet hall designed for weddings, receptions, gala dinners, and large community celebrations.",
    facilities: [
      "Central Air Conditioning",
      "Bridal & Green Room",
      "Catering Prep Kitchen",
      "Chandelier Lighting",
      "Banquet Seating",
      "Valet Parking",
    ],
    imageUrl: "/images/halls/grand-celebration-hall.jpg",
    hourlyRate: 5000,
  },
  {
    name: "Conference Hall",
    location: "Administrative Block, 2nd Floor",
    capacity: 100,
    hallType: "Conference and meetings",
    description:
      "Professional conference room equipped for seminars, board meetings, workshops, and academic presentations.",
    facilities: [
      "High-Speed Wi-Fi",
      "4K Dual Displays",
      "Video Conferencing",
      "Acoustic Panels",
      "Whiteboard & Lectern",
      "Air Conditioning",
    ],
    imageUrl: "/images/halls/conference-hall.jpg",
    hourlyRate: 1500,
  },
  {
    name: "Mini Community Hall",
    location: "West Wing, 1st Floor",
    capacity: 75,
    hallType: "Small events",
    description:
      "Cozy, versatile hall ideal for club meetings, birthday gatherings, study groups, and neighborhood workshops.",
    facilities: [
      "Air Conditioning",
      "Flexible Seating",
      "Bluetooth Audio",
      "Display TV",
      "Tea & Snack Counter",
    ],
    imageUrl: "/images/halls/mini-community-hall.jpg",
    hourlyRate: 1000,
  },
  {
    name: "Open-Air Amphitheatre",
    location: "Central Courtyard Gardens",
    capacity: 350,
    hallType: "Outdoor events",
    description:
      "Tiered outdoor amphitheatre surrounded by landscaped gardens for concerts, festivals, yoga camps, and evening gatherings.",
    facilities: [
      "Tiered Stone Seating",
      "Outdoor Stage Lighting",
      "Weather-Protected Canopy",
      "Power Hookups",
      "Garden Pathways",
    ],
    imageUrl: "/images/halls/open-air-amphitheatre.jpg",
    hourlyRate: 3000,
  },
  {
    name: "Cultural Auditorium",
    location: "Arts & Culture Wing",
    capacity: 400,
    hallType: "Cultural programmes",
    description:
      "Dedicated performing arts auditorium with tiered seating, professional acoustics, and backstage facilities for drama, music, and cultural shows.",
    facilities: [
      "Proscenium Stage",
      "Theatre Lighting Rig",
      "Surround Sound",
      "Backstage Dressing Rooms",
      "Tiered Cushioned Seating",
      "Air Conditioning",
    ],
    imageUrl: "/images/halls/cultural-auditorium.jpg",
    hourlyRate: 4000,
  },
];

async function seedHalls(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(`
      ALTER TABLE halls
        ADD COLUMN IF NOT EXISTS hall_type VARCHAR(80) NOT NULL DEFAULT 'Multipurpose hall',
        ADD COLUMN IF NOT EXISTS facilities TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
        ADD COLUMN IF NOT EXISTS image_url TEXT,
        ADD COLUMN IF NOT EXISTS hourly_rate INTEGER;
    `);

    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'valid_hourly_rate'
        ) THEN
          ALTER TABLE halls
          ADD CONSTRAINT valid_hourly_rate CHECK (hourly_rate IS NULL OR hourly_rate >= 0);
        END IF;
      END $$;
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS halls_name_unique
      ON halls (LOWER(name));
    `);

    for (const hall of DEMO_HALLS) {
      const existing = await client.query(
        `SELECT id FROM halls WHERE LOWER(name) = LOWER($1)`,
        [hall.name],
      );

      if (existing.rows.length > 0) {
        const existingId = Number(existing.rows[0].id);
        await client.query(
          `UPDATE halls
           SET location = $1,
               capacity = $2,
               hall_type = $3,
               description = $4,
               facilities = $5::text[],
               image_url = $6,
               hourly_rate = $7
           WHERE id = $8`,
          [
            hall.location,
            hall.capacity,
            hall.hallType,
            hall.description,
            hall.facilities,
            hall.imageUrl,
            hall.hourlyRate,
            existingId,
          ],
        );
        console.log(`Updated existing hall "${hall.name}" (id: ${existingId}).`);
      } else {
        const inserted = await client.query(
          `INSERT INTO halls (name, location, capacity, hall_type, description, facilities, image_url, hourly_rate, is_active)
           VALUES ($1, $2, $3, $4, $5, $6::text[], $7, $8, TRUE)
           RETURNING id`,
          [
            hall.name,
            hall.location,
            hall.capacity,
            hall.hallType,
            hall.description,
            hall.facilities,
            hall.imageUrl,
            hall.hourlyRate,
          ],
        );
        console.log(
          `Seeded new hall "${hall.name}" (id: ${String(inserted.rows[0].id)}).`,
        );
      }
    }

    await client.query("COMMIT");
    console.log("Hall catalogue seeding completed successfully.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

seedHalls()
  .catch((error: unknown) => {
    console.error("Failed to seed halls:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
