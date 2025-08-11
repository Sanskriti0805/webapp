# Database Migration for Consultation Type Separation

This document contains the SQL commands needed to manually update your database to support separating appointments by consultation type (physical vs video).

## Prerequisites

- Access to your MySQL database
- Backup of your current database (recommended)

## SQL Commands to Run

### 1. Add the new consultationType column

```sql
ALTER TABLE `appointments` ADD COLUMN `consultationType` VARCHAR(191) NOT NULL DEFAULT 'physical';
```

### 2. Update existing appointments (optional)

If you want to set specific appointments as video consultations, you can run:

```sql
-- Example: Update a specific appointment to video consultation
UPDATE `appointments` SET `consultationType` = 'video' WHERE `id` = 'your-appointment-id';

-- Example: Update appointments based on certain criteria
-- UPDATE `appointments` SET `consultationType` = 'video' WHERE `reason` LIKE '%video%' OR `reason` LIKE '%online%';
```

### 3. Verify the changes

```sql
-- Check the new column structure
DESCRIBE `appointments`;

-- View appointments with their consultation types
SELECT `id`, `consultationType`, `reason`, `date`, `startTime` FROM `appointments` LIMIT 10;
```

## What This Migration Does

1. **Adds a new field**: `consultationType` with possible values 'physical' or 'video'
2. **Sets default value**: All existing appointments will default to 'physical'
3. **Maintains backward compatibility**: Existing functionality will continue to work
4. **Enables new UI features**:
   - The appointments page now shows separate sections for physical and video consultations
   - The consultation management page separates consultations by type
   - Video tile only appears for video consultations
   - Physical consultation info card appears for in-person consultations
   - Doctor dashboard shows separate stats for physical vs video consultations

## After Running the Migration

1. The Prisma client has been regenerated to include the new field
2. The UI has been updated to show appointments under two separate headings:
   - **Physical Consultations** (with blue styling and location pin icon)
   - **Video Consultations** (with purple styling and video camera icon)
3. Each section will show appropriate empty states when no appointments exist
4. The consultation management page now separates consultations by type
5. Video consultations show the video tile, physical consultations show an info card
6. The doctor dashboard displays separate statistics for physical vs video consultations

## Rollback (if needed)

If you need to rollback this change:

```sql
ALTER TABLE `appointments` DROP COLUMN `consultationType`;
```

## Notes

- The `consultationType` field is required and cannot be NULL
- Default value is 'physical' for all existing appointments
- You can manually update specific appointments to 'video' as needed
- The UI will automatically filter and display appointments based on this field
