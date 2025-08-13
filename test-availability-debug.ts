import { RRuleSlotManager } from './src/lib/utils/rruleSlots'
import { RRule } from 'rrule'

async function testAvailability() {
  // Test the availability generation with the doctor's actual RRULE
  const testRRULE = "DTSTART:20250101T000000Z\nRRULE:FREQ=WEEKLY;UNTIL=20251231T000000Z;INTERVAL=1;BYDAY=FR,SA"
  const timeRanges = [{ startTime: "09:00", endTime: "17:00" }]

  console.log('Testing availability generation...')
  console.log('RRULE:', testRRULE)
  console.log('Time ranges:', timeRanges)

// Test with different date ranges
const today = new Date()
const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)
const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)

console.log('\nToday:', today.toISOString().split('T')[0])
console.log('Tomorrow:', tomorrow.toISOString().split('T')[0])
console.log('Next week:', nextWeek.toISOString().split('T')[0])

// Test availability generation for next 14 days
const availability = await RRuleSlotManager.generateAvailabilitySlots(
  timeRanges,
  testRRULE,
  14, // maxDays
  30, // sessionDuration
  'test-doctor-id' // doctorId
)

console.log('\nGenerated availability:')
availability.forEach(day => {
  console.log(`${day.date}: ${day.slots.length} slots`)
  day.slots.forEach(slot => {
    console.log(`  - ${slot.time} (available: ${slot.isAvailable})`)
  })
})

// Test with a specific date range that includes Friday/Saturday
const friday = new Date('2025-08-01') // This should be a Friday
const saturday = new Date('2025-08-02') // This should be a Saturday

console.log('\nTesting specific dates:')
console.log('Friday 2025-08-01:', friday.toDateString(), friday.getDay())
console.log('Saturday 2025-08-02:', saturday.toDateString(), saturday.getDay())

// Test RRULE parsing
try {
  const rrule = RRule.fromString(testRRULE)
  const occurrences = rrule.between(
    new Date('2025-08-01'),
    new Date('2025-08-08'),
    true
  )
  console.log('\nRRULE occurrences for Aug 1-8:')
  occurrences.forEach(date => {
    console.log(`  - ${date.toISOString().split('T')[0]} (${date.toDateString()})`)
  })
} catch (error) {
  console.error('Error parsing RRULE:', error)
}
}

// Run the test
testAvailability().catch(console.error) 